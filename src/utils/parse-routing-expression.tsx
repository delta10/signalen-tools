import type { RuleGroupType, RuleType } from "react-querybuilder"
import type {Category, Question} from "@/types/domain/reference-data"
import type {AreaCondition, CategoryRuleValue, QuestionRuleValue} from "@/types/forms/create-expression"
import {getQuestionAnswerValue} from "@/utils/questions.ts";

type Atom = {
    type: "atom"
    field: string
    value: string
    areaType?: string
}

type Group = {
    type: "group"
    combinator: "and" | "or"
    children: Node[]
}

type Node = Atom | Group
type Token =
    | { type: "open" | "close" | "and" | "or" }
    | Atom

/* Split expression code into recognizable tokens */
function tokenize(code: string): Token[] {
    const tokens: Token[] = []
    let position = 0

    const patterns = [
        /^location\s+in\s+areas\.\s*("(?:\\.|[^"\\])*")\.\s*("(?:\\.|[^"\\])*")/,
        /^([A-Za-z_][\w.-]*)\s*==\s*("(?:\\.|[^"\\])*")/,
    ]

    while (position < code.length) {
        const input = code.slice(position)
        const whitespace = input.match(/^\s+/)

        if (whitespace) {
            position += whitespace[0].length
            continue
        }

        if (input[0] === "(" || input[0] === ")") {
            tokens.push({ type: input[0] === "(" ? "open" : "close" })
            position++
            continue
        }

        const operator = input.match(/^(and|or)\b/i)

        if (operator) {
            tokens.push({ type: operator[1].toLowerCase() as "and" | "or" })
            position += operator[0].length
            continue
        }

        const area = input.match(patterns[0])

        if (area) {
            tokens.push({
                type: "atom",
                field: "area",
                areaType: JSON.parse(area[1]),
                value: JSON.parse(area[2]),
            })
            position += area[0].length
            continue
        }

        const condition = input.match(patterns[1])

        if (condition) {
            tokens.push({
                type: "atom",
                field: condition[1],
                value: JSON.parse(condition[2]),
            })
            position += condition[0].length
            continue
        }

        throw new Error(`Unknown expression syntax near: ${input.slice(0, 40)}`)
    }

    return tokens
}

/* Parse tokens into a nested logical tree */
function parseTokens(tokens: Token[]): Node {
    let position = 0

    function parsePrimary(): Node {
        const token = tokens[position++]

        if (!token) throw new Error("Unexpected end of expression")

        if (token.type === "atom") return token

        if (token.type === "open") {
            const node = parseOr()

            if (tokens[position]?.type !== "close") {
                throw new Error("Missing closing parenthesis")
            }

            position++
            return node
        }

        throw new Error(`Unexpected token: ${token.type}`)
    }

    function parseAnd(): Node {
        const children = [parsePrimary()]

        while (tokens[position]?.type === "and") {
            position++
            children.push(parsePrimary())
        }

        return children.length === 1
            ? children[0]
            : { type: "group", combinator: "and", children }
    }

    function parseOr(): Node {
        const children = [parseAnd()]

        while (tokens[position]?.type === "or") {
            position++
            children.push(parseAnd())
        }

        return children.length === 1
            ? children[0]
            : { type: "group", combinator: "or", children }
    }

    const result = parseOr()

    if (position !== tokens.length) {
        throw new Error("Unexpected tokens after expression")
    }

    return result
}

/* Convert an atom into a Query Builder rule */
function mapAtom(atom: Atom, categories: Category[], referenceQuestions: Question[], questions: Atom[] = []): RuleType {
    if (atom.field === "area") {
        if (questions.length > 0) {
            throw new Error("Question cannot belong to an area")
        }

        if (!atom.areaType) {
            throw new Error("Missing area type")
        }

        const areaCondition: AreaCondition = {
            type: atom.areaType,
            code: atom.value,
        }

        return {
            field: "area",
            operator: "=",
            value: [areaCondition],
        }
    }

    if (atom.field !== "sub") {
        const questionValue: QuestionRuleValue = {
            question: atom.field,
            answer: getQuestionAnswerValue(referenceQuestions, atom.field, atom.value)
        }

        return {
            field: "question",
            operator: "=",
            value: questionValue,
        }
    }

    const category = categories.find(
        category => category.name === atom.value
    )

    if (!category) {
        throw new Error(`Unknown category: ${atom.value}`)
    }

    const categoryValue: CategoryRuleValue = {
        categories: [{
            category: String(category.id),
            questions: questions.map(question => ({
                question: question.field,
                answer: getQuestionAnswerValue(referenceQuestions, question.field, question.value)
            })),
        }],
    }

    return {
        field: "category",
        operator: "=",
        value: categoryValue,
    }
}

function isRule(rule: RuleGroupType | RuleType): rule is RuleType {
    return !("rules" in rule)
}

function mergeOrGroup(rules: (RuleGroupType | RuleType)[]): RuleType | null {
    if (rules.length === 0) return null

    if (rules.every(
        (rule) => isRule(rule) && rule.field === "category"
    )) {
        const categories = rules
            .filter(isRule)
            .flatMap((rule) =>
                (rule.value as CategoryRuleValue).categories
            )

        if (
            new Set(categories.map((condition) => condition.category)).size !==
            categories.length
        ) {
            return null
        }

        return {
            field: "category",
            operator: "=",
            value: { categories },
        }
    }

    if (rules.every(
        (rule) => isRule(rule) && rule.field === "area"
    )) {
        const areas = rules
            .filter(isRule)
            .flatMap((rule) => rule.value as AreaCondition[])

        return {
            field: "area",
            operator: "=",
            value: areas,
        }
    }

    return null
}

function flattenAndChildren(children: Node[]): Node[] {
    return children.flatMap((child) =>
        child.type === "group" && child.combinator === "and"
            ? flattenAndChildren(child.children)
            : [child]
    )
}

/* Convert the logical tree into React Query Builder data */
function mapNode(node: Node, categories: Category[], questions: Question[]): RuleGroupType | RuleType {
    if (node.type === "atom") {
        return mapAtom(node, categories, questions)
    }

    if (node.combinator === "and") {
        const children = flattenAndChildren(node.children)

        const categoryAtoms = children.filter(
            (child): child is Atom =>
                child.type === "atom" && child.field === "sub"
        )

        const questionAtoms = children.filter(
            (child): child is Atom =>
                child.type === "atom" &&
                !["sub", "area"].includes(child.field)
        )

        if (categoryAtoms.length === 1 && questionAtoms.length > 0) {
            const category = categoryAtoms[0]

            const referenceCategory = categories.find(
                item => item.name === category.value
            )

            const categoryQuestionAtoms = questionAtoms.filter(atom =>
                questions.some(question =>
                    question.key === atom.field &&
                    referenceCategory !== undefined &&
                    question.categoryIds.includes(referenceCategory.id)
                )
            )

            const remainingChildren = children.filter(
                child =>
                    child !== category &&
                    !categoryQuestionAtoms.some(question => question === child)
            )

            const categoryRule = mapAtom(category, categories, questions, categoryQuestionAtoms)

            if (remainingChildren.length === 0) {
                return categoryRule
            }

            return {
                combinator: "and",
                rules: [
                    categoryRule,
                    ...remainingChildren.map(child =>
                        mapNode(child, categories, questions)
                    )
                ]
            }
        }
    }

    const rules = node.children.map(child =>
        mapNode(child, categories, questions)
    )

    if (node.combinator === "or") {
        const merged = mergeOrGroup(rules)

        if (merged) return merged
    }

    return {
        combinator: node.combinator,
        rules,
    }
}

/* Public parser: expression code -> Query Builder */
export function parseRoutingExpression(code: string, categories: Category[], questions: Question[]): RuleGroupType {
    const tokens = tokenize(code)

    if (tokens.length === 0) {
        throw new Error("Cannot parse an empty expression")
    }

    const tree = parseTokens(tokens)
    const result = mapNode(tree, categories, questions)

    return "rules" in result
        ? result
        : { combinator: "and", rules: [result] }
}

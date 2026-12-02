import {useQuery} from "@tanstack/react-query"
import {QueryBuilder, type Field, type RuleGroupType} from "react-querybuilder"
import {getCategories} from "@/services/categories.tsx"
import {getAreas} from "@/services/areas.tsx"
import type {useRoutingExpressionForm} from "@/hooks/forms/routing-expressions.ts"
import {getQuestions} from "@/services/questions-answers.tsx";
import {RoutingValueEditor} from "@/components/expressions/create-nested-conditions/category-value-editor.tsx";
import {RoutingRuleCard} from "@/components/expressions/create-nested-conditions/routing-rule-card.tsx";
import {RoutingGroupCard} from "@/components/expressions/create-nested-conditions/routing-group-card.tsx";
import {RoutingCombinator} from "@/components/ui/routing-combinator.tsx";
import {RoutingFieldSelector} from "@/components/expressions/create-nested-conditions/routing-field-selector.tsx";
import {RoutingRemoveRule} from "@/components/expressions/create-nested-conditions/routing-remove-rule.tsx";
import {getQueryNodeAtPath, validateRoutingQuery} from "@/utils/validate-routing-query.ts";

type ConditionsBuilderProps = {
    form: ReturnType<typeof useRoutingExpressionForm>
    validatedNodeIds: ReadonlySet<string> | null
}

export function RoutingQueryBuilder({form, validatedNodeIds,}: ConditionsBuilderProps) {
    const {data: categories = []} = useQuery({
        queryKey: ["categories"],
        queryFn: getCategories,
    })

    const {data: areas = []} = useQuery({
        queryKey: ["areas"],
        queryFn: getAreas,
    })
    const {data: questions = []} = useQuery({
        queryKey: ["questions"],
        queryFn: getQuestions,
    })

    const fields: Field[] = [
        {
            name: "category",
            label: "Categorie",
            defaultValue: {
                categories: [],
            }
        },
        {
            name: "area",
            label: "Gebied",
            defaultValue: [],
        },
        {
            name: "question",
            label: "Aanvullende vraag",
            defaultValue: {
                question: "",
                answer: "",
            },
        }
    ]

    return (
        <>
            <h2>Wanneer...</h2>
            <form.Field name="conditions">
                {(field) => {
                    const query = field.state.value as RuleGroupType
                    const validationIssues = validatedNodeIds === null
                        ? []
                        : validateRoutingQuery(query, {categories}).filter((issue) => {
                            if (issue.path.length === 0) {
                                return true
                            }

                            const node = getQueryNodeAtPath(query, issue.path)
                            return node?.id
                                ? validatedNodeIds.has(node.id)
                                : false
                        })

                    return (
                        <QueryBuilder
                            fields={fields}
                            query={query}
                            onQueryChange={field.handleChange}
                            context={{
                                categories,
                                questions,
                                areas,
                                validationIssues,
                            }}
                            showCombinatorsBetweenRules
                            controlElements={{
                                rule: RoutingRuleCard,
                                ruleGroup: RoutingGroupCard,
                                valueEditor: RoutingValueEditor,
                                fieldSelector: RoutingFieldSelector,
                                removeRuleAction: RoutingRemoveRule,
                                inlineCombinator: RoutingCombinator,
                                operatorSelector: () => null,
                            }}
                            operators={[
                                {name: "=", label: "is"},
                            ]}
                            combinators={[
                                {name: "and", label: "EN"},
                                {name: "or", label: "OF"},
                            ]}
                        />
                    )
                }}
            </form.Field>
        </>
    )
}
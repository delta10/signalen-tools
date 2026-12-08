import { useState } from "react"
import { ValueEditor, type ValueEditorProps } from "react-querybuilder"
import {IconChevronDown, IconChevronRight, IconPlus, IconX} from "@tabler/icons-react"
import type { Area, Category, Question } from "@/types/domain/reference-data"
import type {
    AreaCondition,
    CategoryCondition,
    CategoryRuleValue,
    QuestionRuleValue,
} from "@/types/forms/create-expression"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SearchableSelect } from "@/components/ui/searchable-select"
import { SearchableMultiSelect } from "@/components/expressions/create-nested-conditions/searchable-multi-select"
import {Collapsible, CollapsibleContent, CollapsibleTrigger,} from "@/components/ui/collapsible"
import { getQuestionsForCategories } from "@/utils/questions"
import {QuestionValueEditor} from "@/components/expressions/create-nested-conditions/question-value-editor.tsx";
import {getAvailableQuestions, getQuestionDependencyDescription} from "@/utils/question-dependencies.ts";

type EditorContext = {
    categories: Category[]
    questions: Question[]
    areas: Area[]
}

const emptyValue: CategoryRuleValue = {
    categories: [],
}

function CategoryFields({props, categories, questions,}: {
    props: ValueEditorProps
    categories: Category[]
    questions: Question[]
}) {
    const [questionsOpen, setQuestionsOpen] = useState(false)
    const [openCategory, setOpenCategory] = useState<string | null>(null)

    const value: CategoryRuleValue =
        props.value &&
        typeof props.value === "object" &&
        !Array.isArray(props.value) &&
        Array.isArray(props.value.categories)
            ? props.value as CategoryRuleValue
            : emptyValue

    const selectedCategories = value.categories.map(
        (condition) => condition.category
    )

    const availableCategories = value.categories.map((condition) => {
        const category = categories.find(
            (item) => String(item.id) === condition.category
        )

        const availableQuestions = category
            ? getQuestionsForCategories(questions, categories, [category.slug])
            : []

        return { category, condition, availableQuestions }}).filter(
            (item) => item.category && item.availableQuestions.length > 0
    )

    const configuredCount = value.categories.reduce(
        (count, condition) =>
            count + condition.questions.filter(
                question => question.question && question.answer
            ).length,
        0
    )

    function updateCondition(updated: CategoryCondition) {
        props.handleOnChange({
            categories: value.categories.map((condition) =>
                condition.category === updated.category
                    ? updated
                    : condition
            ),
        })
    }

    return (
        <div className="flex min-w-0 flex-col gap-4">

            {/* Categories */}
            <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">
                    Waar gaat de melding over?
                </label>
                <SearchableMultiSelect
                    options={categories.map((category) => ({
                        value: String(category.id),
                        label: category.name,
                        searchTerms: category.slug,
                    }))}
                    value={selectedCategories}
                    onChange={(slugs) => {
                        props.handleOnChange({
                            categories: slugs.map((slug) =>
                                    value.categories.find((item) => item.category === slug) ?? {
                                        category: slug,
                                        questions: [],
                                    }
                            ),
                        })
                    }}
                    placeholder="Selecteer categorieën"
                    searchPlaceholder="Zoek categorie..."
                    disabled={props.disabled}
                    selectedLabel={"categorieën"}
                />
                {selectedCategories.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {selectedCategories.map((slug) => (
                            <Badge key={slug} variant="secondary">
                                {categories.find((category) => String(category.id) === slug )?.name ?? slug}
                            </Badge>
                        ))}
                    </div>
                )}
            </div>

            {/* Additional questions */}
            {availableCategories.length > 0 && (
                <Collapsible
                    open={questionsOpen}
                    onOpenChange={setQuestionsOpen}
                >
                    <CollapsibleTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            className="w-full max-w-md justify-between"
                        >
                            Aanvullende vragen (optioneel)
                            <div className="flex items-center gap-2">
                                {configuredCount > 0 && (
                                    <Badge variant="secondary">
                                        {configuredCount} ingesteld
                                    </Badge>
                                )}
                                {questionsOpen
                                    ? <IconChevronDown size={16} />
                                    : <IconChevronRight size={16} />}
                            </div>
                        </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="space-y-2 pt-3">
                        {availableCategories.map((item) => {
                            const { category, condition, availableQuestions } = item
                            const answers = Object.fromEntries(
                                condition.questions
                                    .filter(question => question.question && question.answer)
                                    .map(question => [question.question, question.answer])
                            )
                            const selectableQuestions = getAvailableQuestions(availableQuestions, answers)

                            function updateQuestions(questions: QuestionRuleValue[]) {
                                updateCondition({...condition, questions})
                            }
                            const isOpen = openCategory === condition.category

                            return (
                                <Collapsible
                                    key={condition.category}
                                    open={isOpen}
                                    onOpenChange={(open) =>
                                        setOpenCategory(open ? condition.category : null)
                                    }
                                >
                                    <div className="rounded-md border p-3">
                                        <CollapsibleTrigger asChild>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                className="w-full justify-between"
                                            >
                                                {category?.name}
                                                <div className="flex items-center gap-2">
                                                    {condition.questions.some(q => q.question && q.answer) && (
                                                        <Badge variant="secondary">
                                                            {condition.questions.filter(q => q.question && q.answer).length} ingesteld
                                                        </Badge>
                                                    )}
                                                    {isOpen
                                                        ? <IconChevronDown size={16} />
                                                        : <IconChevronRight size={16} />}
                                                </div>
                                            </Button>
                                        </CollapsibleTrigger>
                                        <CollapsibleContent className="space-y-3 pt-3">
                                            {condition.questions.map((question, index) => {
                                                const selectedQuestion = availableQuestions.find(
                                                    q => q.key === question.question
                                                )
                                                const isUnavailableFollowUp =
                                                    !!selectedQuestion?.dependencies?.length &&
                                                    !selectableQuestions.some(
                                                        q => q.key === question.question
                                                    )

                                                const options = availableQuestions.filter(q =>
                                                    q.key === question.question ||
                                                    (
                                                        selectableQuestions.some(item => item.key === q.key) &&
                                                        !condition.questions.some(item => item.question === q.key)
                                                    )
                                                )

                                                return (
                                                    <div key={index} className="space-y-3 rounded-md border p-3">
                                                        <div className="flex items-center gap-2">
                                                            <div className="min-w-0 flex-1">
                                                                <SearchableSelect
                                                                    options={options.map(q => ({
                                                                        value: q.key,
                                                                        label: q.label,
                                                                        searchTerms: q.key,
                                                                        description: q.dependencies?.length
                                                                            ? "Vervolgvraag"
                                                                            : undefined
                                                                    }))}
                                                                    value={question.question}
                                                                    onChange={value =>
                                                                        updateQuestions(
                                                                            condition.questions.map((item, i) =>
                                                                                i === index
                                                                                    ? { question: value, answer: "" }
                                                                                    : item
                                                                            )
                                                                        )
                                                                    }
                                                                    ariaLabel={`Aanvullende vraag ${index + 1}`}
                                                                    placeholder="Selecteer aanvullende vraag"
                                                                    searchPlaceholder="Zoek vraag..."
                                                                    disabled={props.disabled}
                                                                />
                                                            </div>

                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon"
                                                                aria-label="Verwijder aanvullende vraag"
                                                                disabled={props.disabled}
                                                                onClick={() =>
                                                                    updateQuestions(
                                                                        condition.questions.filter((_, i) => i !== index)
                                                                    )
                                                                }
                                                            >
                                                                <IconX size={16} />
                                                            </Button>
                                                        </div>

                                                        {selectedQuestion && (
                                                            <>
                                                                {!!selectedQuestion.dependencies?.length && (
                                                                    <p className="text-sm text-muted-foreground">
                                                                        Vervolgvraag bij:{" "}
                                                                        {getQuestionDependencyDescription(
                                                                            selectedQuestion,
                                                                            questions
                                                                        )}
                                                                    </p>
                                                                )}
                                                                {isUnavailableFollowUp && (
                                                                    <p className="text-sm text-amber-600">
                                                                        De voorwaarde voor deze vervolgvraag is niet meer ingesteld!
                                                                    </p>
                                                                )}

                                                                <SearchableSelect
                                                                    options={selectedQuestion.answers.map(answer => ({
                                                                        value: answer.value,
                                                                        label: answer.label,
                                                                    }))}
                                                                    value={question.answer}
                                                                    onChange={answer =>
                                                                        updateQuestions(
                                                                            condition.questions.map((item, i) =>
                                                                                i === index
                                                                                    ? { ...item, answer }
                                                                                    : item
                                                                            )
                                                                        )
                                                                    }
                                                                    ariaLabel={`Antwoord op aanvullende vraag ${index + 1}`}
                                                                    placeholder="Selecteer antwoord"
                                                                    searchPlaceholder="Zoek antwoord..."
                                                                    disabled={props.disabled}
                                                                />
                                                            </>
                                                        )}
                                                    </div>
                                                )
                                            })}

                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="w-full"
                                                disabled={
                                                    props.disabled ||
                                                    condition.questions.some(q => !q.question || !q.answer) ||
                                                    !selectableQuestions.some(q =>
                                                        !condition.questions.some(item => item.question === q.key)
                                                    )
                                                }
                                                onClick={() =>
                                                    updateQuestions([
                                                        ...condition.questions,
                                                        { question: "", answer: "" },
                                                    ])
                                                }
                                            >
                                                <IconPlus size={16} />
                                                Aanvullende vraag toevoegen
                                            </Button>
                                        </CollapsibleContent>
                                    </div>
                                </Collapsible>
                            )
                        })}
                    </CollapsibleContent>
                </Collapsible>
            )}
        </div>
    )
}

export function RoutingValueEditor(props: ValueEditorProps) {
    const { categories, questions, areas } = props.context as EditorContext

    if (props.field === "question") {
        return (
            <QuestionValueEditor props={props} questions={questions} categories={categories} />
        )
    }

    if (props.field === "area") {
        const selectedAreas: AreaCondition[] = Array.isArray(props.value)
            ? props.value
            : []

        const areaOptions = areas.map((area) => ({
            value: JSON.stringify({
                type: area.type.code,
                code: area.code,
            }),
            label: area.name,
            searchTerms: `${area.code} ${area.type.name} ${area.type.code}`,
        }))

        const selectedValues = selectedAreas.map((area) =>
            JSON.stringify(area)
        )

        return (
            <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">
                    In welke gebieden geldt deze routering?
                </label>

                <SearchableMultiSelect
                    options={areaOptions}
                    value={selectedValues}
                    onChange={(values) => {
                        props.handleOnChange(
                            values.map((value) =>
                                JSON.parse(value) as AreaCondition
                            )
                        )
                    }}
                    placeholder="Selecteer gebieden"
                    searchPlaceholder="Zoek gebieden..."
                    disabled={props.disabled}
                    selectedLabel="gebieden"
                />

                {selectedAreas.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {selectedAreas.map((condition) => {
                            const area = areas.find(
                                (area) =>
                                    area.code === condition.code &&
                                    area.type.code === condition.type
                            )

                            return (
                                <Badge
                                    key={JSON.stringify(condition)}
                                    variant="secondary"
                                >
                                    {area?.name ??
                                        `${condition.type}: ${condition.code}`}
                                </Badge>
                            )
                        })}
                    </div>
                )}
            </div>
        )
    }

    if (props.field !== "category") {
        return <ValueEditor {...props} />
    }

    return (
        <CategoryFields
            props={props}
            categories={categories}
            questions={questions}
        />
    )
}
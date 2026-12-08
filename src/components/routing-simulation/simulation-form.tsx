import {Separator} from "@/components/ui/separator.tsx";
import {useRoutingSimulationForm} from "@/hooks/forms/use-routing-simulation-form.ts";
import {Button} from "@/components/ui/button.tsx";
import {useQuery} from "@tanstack/react-query";
import {getCategories} from "@/services/categories.tsx";
import {Skeleton} from "@/components/ui/skeleton.tsx";
import {Link, useNavigate, useSearch} from "@tanstack/react-router";
import {getAreas} from "@/services/areas.tsx";
import {useQuestions} from "@/hooks/questions/use-questions";
import {getSelectedRoutingExpression, simulateRouting} from "@/utils/routing-simulations.ts";
import type {RoutingSimulationFormData, SimulationFormProps} from "@/types/routing-simulations.ts";
import {useExpressions} from "@/hooks/import-export/use-expressions.ts";
import {SearchableSelect} from "@/components/ui/searchable-select.tsx";
import {getQuestionsForCategoryId} from "@/utils/questions";
import {SimulationQuestionFields} from "@/components/routing-simulation/simulation-question-fields.tsx";
import {filterAvailableAnswers} from "@/utils/question-dependencies.ts";
import {useEffect, useRef, useState} from "react";
import {createSimulationPrefill} from "@/utils/create-simulation-prefill.ts";

export function SimulationForm({onSimulationComplete}: SimulationFormProps) {
    const [initialValues, setInitialValues] = useState<RoutingSimulationFormData>()
    const form = useRoutingSimulationForm(initialValues)

    const initializedRef = useRef(false)
    const [isInitialized, setIsInitialized] = useState(false)
    const [prefillFailed, setPrefillFailed] = useState(false)

    const navigate = useNavigate()

    const { expressionId } = useSearch({
        from: "/routing-expressions/simulate",
    })

    const {
        data: categories = [],
        isLoading: isCategoriesLoading,
        error: categoriesError,
    } = useQuery({
        queryKey: ["categories"],
        queryFn: getCategories,
    })

    const {
        data: areas = [],
        isLoading: isAreasLoading,
        error: areasError,
    } = useQuery({
        queryKey: ["areas"],
        queryFn: getAreas,
    })

    const {
        data: questions = [],
        isLoading: isQuestionsLoading,
        error: questionsError,
    } = useQuestions()

    const {
        data: expressions = [],
        isLoading: isExpressionsLoading,
        error: expressionsError,
    } = useExpressions()

    const sourceExpression = expressions.find(
        expression => expression.id === expressionId
    )

    const isLoading =
        isCategoriesLoading ||
        isAreasLoading ||
        isQuestionsLoading ||
        isExpressionsLoading

    const hasError =
        categoriesError ||
        areasError ||
        questionsError ||
        expressionsError

    useEffect(() => {
        if (isLoading || hasError || initializedRef.current) {
            return
        }

        initializedRef.current = true

        if (sourceExpression) {
            const initialValues = createSimulationPrefill(
                sourceExpression.code,
                categories,
                areas,
                questions
            )

            if (initialValues) {
                setInitialValues(initialValues)
                form.reset(initialValues)
            } else {
                setPrefillFailed(true)
            }
        }

        setIsInitialized(true)
    }, [
        isLoading,
        hasError,
        sourceExpression,
        categories,
        areas,
        questions,
        form,
    ])

    if (isLoading) {
        return <Skeleton className="h-12" />
    }

    if (hasError) {
        return (
            <div className="h-full flex flex-col">
                <h1>Routing Expressions</h1>

                <div className="flex flex-col items-center justify-center gap-4 flex-1">
                    <p>Er is iets misgegaan</p>

                    <Button className="rounded-sm" size="lg" asChild>
                        <Link to="/" className="flex items-center gap-1">
                            Terug naar Home
                        </Link>
                    </Button>
                </div>
            </div>
        )
    }

    if (!isInitialized) {
        return <Skeleton className="h-12" />
    }

    return (
        <div className="flex flex-col">
            <h1 className="text-xl">Melding maken</h1>

            {sourceExpression && (
                <p className="text-sm text-muted-foreground">
                    Testen van routeringsregel:{" "}
                    <span className="font-medium text-foreground">
                        {sourceExpression.name}
                    </span>
                </p>
            )}

            {prefillFailed && (
                <p className="text-sm text-amber-600">
                    De voorwaarden konden niet automatisch worden
                    ingevuld. Stel de melding handmatig samen.
                </p>
            )}

            <Separator className="my-2" />

            <form
                className="flex flex-col flex-1 gap-4"
                onSubmit={(e) => {
                    e.preventDefault()
                    form.handleSubmit()
                }}
            >
                <form.Field name="category">
                    {(field) => (
                        <div className="flex items-center gap-4">
                            <label className="w-24" htmlFor={field.name}>
                                Categorie:
                            </label>

                            <SearchableSelect
                                options={categories.map(category => ({
                                    value: String(category.id),
                                    label: category.name,
                                    searchTerms: category.slug,
                                }))}
                                value={field.state.value}
                                onChange={(category) => {
                                    field.handleChange(category)
                                    form.setFieldValue("answers", {})
                                }}
                                placeholder="Selecteer een categorie"
                                searchPlaceholder="Zoek categorie..."
                                className="max-w-60"
                            />
                        </div>
                    )}
                </form.Field>

                <form.Field name="area">
                    {(field) => (
                        <div className="flex items-center gap-4">
                            <label className="w-24" htmlFor={field.name}>
                                Gebied:
                            </label>

                            <SearchableSelect
                                options={areas.map(area => ({
                                    value: area.code,
                                    label: area.name,
                                    searchTerms: area.code,
                                }))}
                                value={field.state.value}
                                onChange={field.handleChange}
                                placeholder="Selecteer een gebied"
                                searchPlaceholder="Zoek gebied..."
                                className="max-w-60"
                            />
                        </div>
                    )}
                </form.Field>

                <form.Subscribe selector={(state) => state.values.category}>
                    {(selectedCategory) => {
                        const relevantQuestions = getQuestionsForCategoryId(
                            questions,
                            selectedCategory
                        ).filter(question => question.answers.length > 0)

                        return (
                            <form.Field name="answers">
                                {(field) => (
                                    <SimulationQuestionFields
                                        key={selectedCategory}
                                        questions={relevantQuestions}
                                        answers={field.state.value}
                                        onChange={field.handleChange}
                                    />
                                )}
                            </form.Field>
                        )
                    }}
                </form.Subscribe>

                <div className="mt-auto flex items-center justify-center gap-4">
                    <Button
                        type="button"
                        size="lg"
                        className="flex-1"
                        onClick={() => {
                            const formValues = form.state.values

                            const relevantQuestions = getQuestionsForCategoryId(
                                questions,
                                formValues.category
                            ).filter(question => question.answers.length > 0)

                            const value = {
                                ...formValues,
                                answers: filterAvailableAnswers(
                                    relevantQuestions,
                                    formValues.answers
                                ),
                            }

                            const results = simulateRouting(
                                value,
                                expressions,
                                categories,
                                questions
                            )

                            const selectedRoutingExpression =
                                getSelectedRoutingExpression(results)

                            onSimulationComplete(
                                value,
                                results,
                                selectedRoutingExpression
                            )
                        }}
                    >
                        Testen
                    </Button>

                    <Button
                        type="button"
                        variant="secondary"
                        size="lg"
                        className="flex-1"
                        onClick={() => {
                            navigate({to: "/routing-expressions"})
                        }}
                    >
                        Annuleren
                    </Button>
                </div>

                <Separator className="my-2" />
            </form>
        </div>
    )
}
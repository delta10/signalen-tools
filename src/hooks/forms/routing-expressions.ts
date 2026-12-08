import { useForm } from "@tanstack/react-form"
import { useNavigate } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { useRef } from "react"
import type { RuleGroupType } from "react-querybuilder"
import { toast } from "sonner"
import type { RoutingExpressionFormData } from "@/types/forms/create-expression"
import type { Expression } from "@/types/domain/routing"
import { useExpressionActions } from "@/hooks/import-export/use-expressions"
import { getDepartments } from "@/services/departments"
import { getCategories } from "@/services/categories"
import { expressionRepository } from "@/repositories/expression-repository"
import { validateRoutingQuery } from "@/utils/validate-routing-query"
import { validateManualExpression } from "@/utils/validate-manual-expression"
import { mapCreateExpressionFormToDomain } from "@/mappers/create-expression"
import {getQuestions} from "@/services/questions-answers.tsx";

type UseRoutingExpressionFormOptions = {
    initialValues?: RoutingExpressionFormData
    expression?: Expression
}

export type SaveAction = "save" | "save-and-test" | "save-and-new" | "save-and-duplicate"

const defaultValues: RoutingExpressionFormData = {
    name: "",
    order: 0,
    isActive: true,
    department: "",
    user: "",
    inputMode: "visual",
    manualCode: "",
    conditions: { combinator: "and", rules: [] },
}

export function useRoutingExpressionForm({initialValues, expression}: UseRoutingExpressionFormOptions = {}) {
    const navigate = useNavigate()
    const saveActionRef = useRef<SaveAction>("save")
    const { add, update } = useExpressionActions()
    const { data: departments } = useQuery({ queryKey: ["departments"], queryFn: getDepartments })
    const { data: categories } = useQuery({ queryKey: ["categories"], queryFn: getCategories })

    const { data: questions } = useQuery({ queryKey: ["questions"], queryFn: getQuestions })

    const form = useForm({
        defaultValues: initialValues ?? defaultValues,
        onSubmit: async ({ value }) => {
            if (!departments || !categories || !questions) {
                toast.error("De benodigde gegevens zijn niet geladen.")
                return
            }
            if (!value.name.trim() || !value.department) return

            if (value.inputMode === "manual") {
                const error = validateManualExpression(value.manualCode)
                if (error) {
                    toast.error(error)
                    return
                }
            } else if (validateRoutingQuery(value.conditions as RuleGroupType, { categories }).length > 0) {
                return
            }

            try {
                if (expressionRepository.existsByName(value.name, expression?.id)) {
                    throw new Error("Er bestaat al een Routing Expression met deze naam.")
                }
                const savedExpression = mapCreateExpressionFormToDomain(value, departments, categories, questions, expression)
                if (expression) {
                    update(savedExpression)
                    toast.success("Routeringsregel succesvol aangepast")
                } else {
                    add(savedExpression)
                    toast.success("Routeringsregel succesvol toegevoegd")
                }

                const action = saveActionRef.current
                saveActionRef.current = "save"
                if (action === "save-and-test") {
                    await navigate({
                        to: "/routing-expressions/simulate",
                        search: {
                            expressionId: savedExpression.id,
                        },
                    })
                } else if (action === "save-and-new") {
                    form.reset()
                } else if (action === "save-and-duplicate") {
                    form.setFieldValue("name", "")
                } else {
                    await navigate({ to: "/routing-expressions" })
                }
            } catch (error) {
                toast.error(error instanceof Error ? error.message : "De routeringsregel kon niet worden opgeslagen.")
            }
        },
    })

    const submitWithAction = (action: SaveAction) => {
        if (form.state.isSubmitting) return
        saveActionRef.current = action
        return form.handleSubmit()
    }

    return { form, submitWithAction }
}

export type RoutingExpressionForm = ReturnType<typeof useRoutingExpressionForm>["form"]

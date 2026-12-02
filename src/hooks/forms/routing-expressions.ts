import { useForm } from "@tanstack/react-form"
import type { RoutingExpressionFormData } from "@/types/forms/create-expression.ts"
import {useNavigate} from "@tanstack/react-router";
import {useQuery} from "@tanstack/react-query";
import {toast} from "sonner";
import {validateManualExpression} from "@/utils/validate-manual-expression.ts";
import { useRef } from "react"
import {useExpressionActions} from "@/hooks/import-export/use-expressions.ts"
import {getDepartments} from "@/services/departments.tsx";
import {mapCreateExpressionFormToDomain} from "@/mappers/create-expression.ts";
import {getCategories} from "@/services/categories.tsx";
import {expressionRepository} from "@/repositories/expression-repository.ts";

export type SaveAction =
    | "save"
    | "save-and-test"
    | "save-and-new"
    | "save-and-duplicate"

const defaultValues: RoutingExpressionFormData = {
    name: "",
    order: 0,
    isActive: true,
    department: "",
    conditionGroups: [],
    conditionOperator: "AND",
    inputMode: "visual",
    manualCode: "",
    user: "",
}

export function useRoutingExpressionForm() {
    const navigate = useNavigate()
    const saveActionRef = useRef<SaveAction>("save")
    const { add } = useExpressionActions()

    const { data: departments = [] } = useQuery({
        queryKey: ["departments"],
        queryFn: getDepartments,
    })

    const { data: categories = [] } = useQuery({
        queryKey: ["categories"],
        queryFn: getCategories,
    })

    const form = useForm({
        defaultValues,
        onSubmit: async ({ value }) => {
            if (value.inputMode === "manual") {
                const error = validateManualExpression(value.manualCode)

                if (error) {
                    toast.error(error)
                    return
                }
            }

            try {
                if (expressionRepository.existsByName(value.name)) {
                    throw new Error(
                        "Er bestaat al een Routing Expression met deze naam."
                    )
                }

                const newExpression = mapCreateExpressionFormToDomain(
                    value,
                    departments,
                    categories
                )
                add(newExpression)

                toast.success("Routing Expression succesvol toegevoegd")

                const action = saveActionRef.current
                saveActionRef.current = "save"

                switch (action) {
                    case "save-and-test":
                        await navigate({ to: "/routing-expressions/simulate" })
                        break
                    case "save-and-new":
                        form.reset()
                        break
                    case "save-and-duplicate":
                        form.setFieldValue("name", "")
                        break
                    default:
                        await navigate({ to: "/routing-expressions" })
                }
            } catch (error) {
                toast.error(
                    error instanceof Error
                        ? error.message
                        : "Routing Expression kon niet worden toegevoegd."
                )
            }
        },
    })
    const submitWithAction = (action: SaveAction) => {
        if (form.state.isSubmitting) return

        saveActionRef.current = action
        return form.handleSubmit()
    }

    return {form, submitWithAction}
}

export type RoutingExpressionForm =
    ReturnType<typeof useRoutingExpressionForm>["form"]
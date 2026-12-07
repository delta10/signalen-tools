import type { RoutingExpressionFormData } from "@/types/forms/create-expression"
import type { Expression } from "@/types/domain/routing"
import type {Category, Department, Question} from "@/types/domain/reference-data"
import type { RuleGroupType } from "react-querybuilder"
import { mapRoutingQueryToCode } from "@/mappers/query-to-expression"

export function mapCreateExpressionFormToDomain(
    values: RoutingExpressionFormData,
    departments: Department[],
    categories: Category[],
    questions: Question[],
    expression?: Expression,
): Expression {
    const department = departments.find(
        (department) => department.code === values.department
    )

    if (!department) {
        throw new Error("De geselecteerde afdeling is niet gevonden.")
    }

    const code = values.inputMode === "manual"
        ? values.manualCode.trim()
        : mapRoutingQueryToCode(values.conditions as RuleGroupType, { categories, questions })

    return {
        id: expression?.id ?? crypto.randomUUID(),
        name: values.name.trim(),
        code,
        type: expression?.type ?? "routing",
        isActive: values.isActive,
        routing: {
            department,
            order: values.order,
            user: values.user.trim() || null,
        },
    }
}
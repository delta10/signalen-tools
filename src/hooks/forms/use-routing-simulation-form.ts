import type { RoutingSimulationFormData } from "@/types/routing-simulations"
import { useForm } from "@tanstack/react-form"

const defaultValues: RoutingSimulationFormData = {
    category: "",
    area: "",
    answers: {},
}

export function useRoutingSimulationForm(initialValues?: RoutingSimulationFormData) {
    return useForm({
        defaultValues: initialValues ?? defaultValues,
        onSubmit: async ({ value }) => {
            console.log(value)
        },
    })
}
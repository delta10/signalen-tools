import type { useRoutingExpressionForm } from "@/hooks/forms/routing-expressions.ts";
import { useQuery } from "@tanstack/react-query";
import { getDepartments } from "@/services/departments.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Link } from "@tanstack/react-router";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu.tsx";
import { useUsers } from "@/hooks/users/use-users.ts";
import {
    type SearchableOption,
    SearchableSelect
} from "@/components/ui/searchable-select.tsx";

type DestinationsFieldProps = {
    form: ReturnType<typeof useRoutingExpressionForm>
}

export function DestinationsField({ form }: DestinationsFieldProps) {
    const {
        data: departments = [],
        isLoading: isDepartmentsLoading,
        error: departmentsError,
    } = useQuery({
        queryKey: ["departments"],
        queryFn: getDepartments,
    })

    const {
        data: users = [],
        isLoading: isUsersLoading,
        error: usersError,
    } = useUsers()

    if (isDepartmentsLoading || isUsersLoading) {
        return <Skeleton className="h-12" />
    }

    if (departmentsError || usersError) {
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

    function validateDepartment(value: string): string | undefined {
        if (!value) {
            return "Selecteer een afdeling."
        }

        if (!departments.some(department => department.code === value)) {
            return "Selecteer een geldige afdeling."
        }

        return undefined
    }

    return (
        <>
            <h2>Dan...</h2>

            <div className="flex justify-start gap-4">
                <form.Field
                    name="department"
                    validators={{
                        onSubmit: ({ value }) => validateDepartment(value),
                        onChange: ({ value, fieldApi }) =>
                            fieldApi.form.state.submissionAttempts > 0
                                ? validateDepartment(value)
                                : undefined,
                    }}
                >
                    {(field) => {
                        const selectedDepartment = departments.find(
                            department => department.code === field.state.value
                        )

                        return (
                            <div className="flex flex-col gap-2">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className={
                                                field.state.meta.errors.length > 0
                                                    ? "border-destructive"
                                                    : undefined
                                            }
                                        >
                                            {selectedDepartment?.name ??
                                                "Selecteer afdeling"}
                                        </Button>
                                    </DropdownMenuTrigger>

                                    <DropdownMenuContent>
                                        {departments.map(department => (
                                            <DropdownMenuItem
                                                key={department.code}
                                                onSelect={() => {
                                                    field.handleChange(department.code)

                                                    const selectedUser =
                                                        form.getFieldValue("user")

                                                    if (!selectedUser) return

                                                    const isUserAvailable = users.some(
                                                        user =>
                                                            user.email === selectedUser &&
                                                            user.isActive &&
                                                            user.departments.includes(
                                                                department.code
                                                            )
                                                    )

                                                    if (!isUserAvailable) {
                                                        form.setFieldValue("user", "")
                                                    }
                                                }}
                                            >
                                                {department.name}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>

                                {field.state.meta.errors.length > 0 && (
                                    <p className="text-sm text-destructive">
                                        {field.state.meta.errors[0]}
                                    </p>
                                )}
                            </div>
                        )
                    }}
                </form.Field>

                <form.Subscribe
                    selector={(state) => state.values.department}
                >
                    {(selectedDepartment) => {
                        const availableUsers = users.filter(
                            user =>
                                user.isActive &&
                                user.departments.includes(selectedDepartment)
                        )

                        const userOptions: SearchableOption[] = [
                            {
                                value: "",
                                label: "Geen gebruiker",
                            },
                            ...availableUsers.map(user => ({
                                value: user.email,
                                label: user.email,
                            })),
                        ]

                        return (
                            <form.Field name="user">
                                {(field) => (
                                    <SearchableSelect
                                        options={userOptions}
                                        value={field.state.value}
                                        onChange={field.handleChange}
                                        placeholder="Selecteer gebruiker (optioneel)"
                                        searchPlaceholder="Zoek gebruiker..."
                                        disabled={
                                            !selectedDepartment ||
                                            isUsersLoading ||
                                            !!usersError
                                        }
                                        className="w-72"
                                    />
                                )}
                            </form.Field>
                        )
                    }}
                </form.Subscribe>
            </div>
        </>
    )
}
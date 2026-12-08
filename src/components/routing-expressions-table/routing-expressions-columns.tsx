import {HighlightText} from "@/components/ui/highlight-text.tsx";
import {routingTypeLabels} from "@/utils/routing-expressions.ts";
import {Badge} from "@/components/ui/badge.tsx";
import {IconCheck, IconX} from "@tabler/icons-react";
import type {ColumnDef} from "@tanstack/react-table";
import type {features} from "@/components/routing-expressions-table/table-config.tsx";
import type {RoutingExpressionTableRow} from "@/types/view-models/table.ts";

export function getColumns(globalFilter: string): ColumnDef<typeof features, RoutingExpressionTableRow>[] {
    return [
        {
            accessorKey: "order",
            header: "Order",
            sortFn: (rowA, rowB) => {
                const orderA = rowA.original.order
                const orderB = rowB.original.order

                if (orderA === "") return orderB === "" ? 0 : -1
                if (orderB === "") return 1

                return Number(orderA) - Number(orderB)
            },
        },
        {
            accessorKey: "name",
            header: "Naam",
            sortFn: "text",
            cell: ({ row }) => (
                <HighlightText
                    text={row.original.name}
                    searchTerm={globalFilter}
                />
            ),
        },
        {
            id: "types",
            header: "Type",
            accessorFn: (row) =>
                row.types
                    .map((type) => routingTypeLabels[type])
                    .join(" "),
            cell: ({ row }) => (
                <>
                    {row.original.types.map((type) => (
                        <Badge key={type} variant={type} className="my-2">
                            <HighlightText
                                text={routingTypeLabels[type]}
                                searchTerm={globalFilter}
                            />
                        </Badge>
                    ))}
                </>
            ),
        },
        {
            id: "categories",
            header: "Categorie",
            accessorFn: (row) => row.categories.join(" "),
            cell: ({ row }) => {
                const categories = row.original.categories
                const remainingCount = categories.length - 3

                return (
                    <div className="text-sm">
                        {categories.length > 0 ? (
                            <>
                                <HighlightText
                                    text={categories.slice(0, 3).join(", ")}
                                    searchTerm={globalFilter}
                                />

                                {remainingCount > 0 && (
                                    <span className="ml-1 text-muted-foreground">
                                        +{remainingCount} meer
                                    </span>
                                )}
                            </>
                        ) : (
                            "-"
                        )}
                    </div>
                )
            },
        },
        {
            id: "areas",
            header: "Gebied",
            accessorFn: (row) => row.areas.join(" "),
            cell: ({ row }) => (
                <>
                    {row.original.areas.length > 0
                        ? row.original.areas.map((area) => (
                            <div key={area}>
                                <HighlightText
                                    text={area}
                                    searchTerm={globalFilter}
                                />
                            </div>
                        ))
                        : "-"
                    }
                </>
            ),
        },
        {
            id: "questionAnswers",
            header: "Aanvullende vraag/Antwoord",
            accessorFn: (row) => row.questionAnswers.join(" "),
            cell: ({ row }) => (
                <>
                    {row.original.questionAnswers.length > 0
                        ? row.original.questionAnswers.map((questionAnswer) => (
                            <div key={questionAnswer}>
                                <HighlightText
                                    text={questionAnswer}
                                    searchTerm={globalFilter}
                                />
                            </div>
                        ))
                        : "-"
                    }
                </>
            ),
        },
        {
            accessorKey: "department",
            header: "Routering",
            cell: ({ row }) => (
                <HighlightText
                    text={row.original.department}
                    searchTerm={globalFilter}
                />
            ),
        },
        {
            accessorKey: "isActive",
            header: "Actief",
            cell: ({ row }) => (
                <>
                    {row.original.isActive
                        ? <IconCheck className="text-green-600" />
                        : <IconX className="text-red-600" />
                    }
                </>
            ),
        },
    ]
}

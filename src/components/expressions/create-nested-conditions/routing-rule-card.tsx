import { Rule, type RuleProps } from "react-querybuilder"
import { IconMapPin, IconTag } from "@tabler/icons-react"
import {Card, CardContent, CardHeader, CardTitle,} from "@/components/ui/card"
import {getValidationIssuesForPath, type ValidationIssue} from "@/utils/validate-routing-query.ts";
import {cn} from "@/lib/utils";

export function RoutingRuleCard(props: RuleProps) {
    const isCategory = props.rule.field === "category"

    const validationIssues: ValidationIssue[] = props.context?.validationIssues ?? []
    const issues = getValidationIssuesForPath(validationIssues, props.path)
    const hasErrors = issues.length > 0

    return (
        <Card className={cn(
                "relative min-w-0 gap-4 py-4",
                hasErrors && "border-destructive"
            )}
        >
            <CardHeader className="px-4 pr-14">
                <CardTitle className="flex items-center gap-2 text-sm">
                    {isCategory ? (
                        <IconTag size={18} />
                    ) : (
                        <IconMapPin size={18} />
                    )}

                    {isCategory ? "Categorie" : "Gebied"}
                </CardTitle>
            </CardHeader>

            <CardContent
                className="px-4 [&_.rule]:flex [&_.rule]:min-w-0 [&_.rule]:flex-col [&_.rule]:items-stretch [&_.rule]:gap-4"
            >
                <Rule {...props} />

                {hasErrors && (
                    <div className="mt-3 space-y-1">
                        {issues.map((issue, index) => (
                            <p
                                key={index}
                                className="text-sm text-destructive"
                            >
                                {issue.message}
                            </p>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
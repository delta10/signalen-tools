import {Button} from "@/components/ui/button.tsx";
import {Separator} from "@/components/ui/separator.tsx";
import {useRoutingExpressionForm} from "@/hooks/forms/routing-expressions.ts";
import {GeneralFields} from "@/components/expressions/general-fields.tsx";
import {DestinationsField} from "@/components/expressions/destinations-field.tsx";
import {RoutingQueryBuilder} from "@/components/expressions/create-nested-conditions/query-builder.tsx";
import {useState} from "react";
import {collectQueryNodeIds} from "@/utils/validate-routing-query.ts";
import type {RuleGroupType} from "react-querybuilder";

export function CreateForm() {
    const form = useRoutingExpressionForm()
    const [validatedNodeIds, setValidatedNodeIds] = useState<Set<string> | null>(null)

    return (
        <form className={"flex w-full min-w-0 flex-col items-start gap-2"}
              onSubmit={(e) => {
                  e.preventDefault()

                  setValidatedNodeIds(
                      collectQueryNodeIds(
                          form.state.values.conditions as RuleGroupType
                      )
                  )
                  form.handleSubmit()
              }}>
            <GeneralFields form={form} />

            <Separator className={"my-4"} />

            <div className="w-full min-w-0">
                <RoutingQueryBuilder
                    form={form}
                    validatedNodeIds={validatedNodeIds}
                />
            </div>

            <Separator className={"my-4"} />

            <DestinationsField form={form} />

            <p className={"text-muted-foreground my-4"}>* Verplicht Veld</p>
            <Button type="submit">
                Opslaan
            </Button>
        </form>
    )
}
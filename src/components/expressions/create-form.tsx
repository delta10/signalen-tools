import {useRef, useState} from "react"
import { useQuery } from "@tanstack/react-query"
import type { RuleGroupType } from "react-querybuilder"
import { toast } from "sonner"
import { IconDots, IconCode } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useRoutingExpressionForm, type SaveAction } from "@/hooks/forms/routing-expressions"
import { GeneralFields } from "@/components/expressions/general-fields"
import { DestinationsField } from "@/components/expressions/destinations-field"
import { RoutingQueryBuilder } from "@/components/expressions/create-nested-conditions/query-builder"
import { collectQueryNodeIds, validateRoutingQuery } from "@/utils/validate-routing-query"
import { validateManualExpression } from "@/utils/validate-manual-expression"
import { parseRoutingExpression } from "@/utils/parse-routing-expression"
import { mapRoutingQueryToCode } from "@/mappers/query-to-expression"
import { getCategories } from "@/services/categories"
import { getQuestions } from "@/services/questions-answers"
import type { RoutingExpressionFormData } from "@/types/forms/create-expression"
import type { Expression } from "@/types/domain/routing"

type CreateFormProps = {
    initialValues?: RoutingExpressionFormData
    expression?: Expression
}

export function CreateForm({initialValues, expression}: CreateFormProps) {
    const { form, submitWithAction } = useRoutingExpressionForm({ initialValues, expression })
    const [validatedNodeIds, setValidatedNodeIds] = useState<Set<string> | null>(null)
    const [isCodeEditorOpen, setIsCodeEditorOpen] = useState(false)
    const formRef = useRef<HTMLFormElement>(null)
    const requestedActionRef = useRef<SaveAction>("save")
    const { data: categories } = useQuery({ queryKey: ["categories"], queryFn: getCategories })
    const { data: questions } = useQuery({ queryKey: ["questions"], queryFn: getQuestions })

    function submit(action: SaveAction) {
        setValidatedNodeIds(collectQueryNodeIds(form.state.values.conditions as RuleGroupType))
        void submitWithAction(action)
    }

    function requestSave(action: SaveAction) {
        requestedActionRef.current = action

        formRef.current?.requestSubmit()

        requestedActionRef.current = "save"
    }

    function generateCode(query: RuleGroupType): string {
        if (!categories || !questions) return ""

        if (validateRoutingQuery(query, { categories }).length > 0) {
            return ""
        }

        try {
            return mapRoutingQueryToCode(query, {
                categories,
                questions,
            })
        } catch {
            return ""
        }
    }

    function switchMode(mode: "visual" | "manual") {
        const values = form.state.values
        if (values.inputMode === mode) return
        if (!categories || !questions) {
            toast.error("De benodigde gegevens zijn niet geladen.")
            return
        }
        if (mode === "visual" && values.manualCode.trim()) {
            try {
                form.setFieldValue("conditions", parseRoutingExpression(values.manualCode, categories, questions))
            } catch {
                toast.error("Deze code kan niet in de voorwaardenbouwer worden weergegeven.")
                return
            }
        } else if (mode === "manual") {
            const query = values.conditions as RuleGroupType
            if (validateRoutingQuery(query, { categories }).length === 0) {
                try {
                    form.setFieldValue("manualCode", mapRoutingQueryToCode(query, { categories, questions }))
                } catch {
                    toast.error("De voorwaarden konden niet worden omgezet naar code.")
                    return
                }
            }
        }
        form.setFieldValue("inputMode", mode)
    }

    return (
        <>
            <form
                className={`grid w-full min-w-0 items-start gap-6 ${
                    isCodeEditorOpen
                        ? "xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
                        : "grid-cols-1"
                }`}
                ref={formRef}
                onSubmit={(event) => {
                    event.preventDefault()
                    submit(requestedActionRef.current)
                }}
            >
                <div className="flex w-full min-w-0 flex-col items-start gap-2">
                    <div className="flex w-full justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setIsCodeEditorOpen(current => !current)}
                        >
                            <IconCode />
                            {isCodeEditorOpen ? "Code verbergen" : "Code weergeven"}
                        </Button>
                    </div>
                    <GeneralFields form={form} expressionId={expression?.id} />
                    <Separator className="my-4" />
                    <form.Field name="inputMode">
                        {(modeField) => (
                            <div className="flex w-full min-w-0 flex-col gap-4">
                                <div className="flex gap-2">
                                    <Button type="button" variant={modeField.state.value === "visual" ? "default" : "outline"} onClick={() => switchMode("visual")}>Voorwaarden opstellen</Button>
                                    <Button type="button" variant={modeField.state.value === "manual" ? "default" : "outline"} onClick={() => switchMode("manual")}>Code invoeren</Button>
                                </div>
                                {modeField.state.value === "visual" ? (
                                    <RoutingQueryBuilder form={form} validatedNodeIds={validatedNodeIds} />
                                ) : (
                                    <form.Field name="manualCode">
                                        {(field) => {
                                            const error = field.state.value ? validateManualExpression(field.state.value) : undefined
                                            return (
                                                <div className="flex w-full max-w-2xl flex-col gap-2">
                                                    <Label htmlFor="manualCode">Expression-code</Label>
                                                    <Textarea id="manualCode" value={field.state.value} onChange={(event) => field.handleChange(event.target.value)} placeholder={'sub == "Afvalbak"'} className="min-h-48 font-mono" aria-invalid={Boolean(error)} />
                                                    {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
                                                    <p className="text-muted-foreground text-sm">Voer alleen de expression-code in, zonder JSON-object.</p>
                                                </div>
                                            )
                                        }}
                                    </form.Field>
                                )}
                            </div>
                        )}
                    </form.Field>
                    <Separator className="my-4" />
                    <DestinationsField form={form} />
                    <p className="text-muted-foreground my-4">* Verplicht veld</p>
                    <form.Subscribe selector={(state) => state.isSubmitting}>
                        {(isSubmitting) => (
                            <div className="flex items-center gap-2">
                                <Button type="submit" disabled={isSubmitting}>{expression ? "Wijzigingen opslaan" : "Opslaan"}</Button>
                                {!expression && (
                                    <>
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            disabled={isSubmitting}
                                            onClick={() => requestSave("save-and-test")}
                                        >
                                            Opslaan en testen
                                        </Button>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    disabled={isSubmitting}
                                                    aria-label="Meer opslagopties"
                                                >
                                                    <IconDots />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="start" className="min-w-60">
                                                <DropdownMenuItem
                                                    onSelect={() => requestSave("save-and-new")}
                                                >
                                                    Opslaan en nieuwe toevoegen
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onSelect={() => requestSave("save-and-duplicate")}
                                                >
                                                    Opslaan en dupliceren
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </>
                                )}
                            </div>
                        )}
                    </form.Subscribe>
                </div>
                {isCodeEditorOpen && (
                    <div className="flex min-w-0 flex-col gap-4 rounded-lg border p-4">
                        <h2 className="font-semibold">Expression-code</h2>

                        <form.Subscribe
                            selector={(state) => state.values.conditions}
                        >
                            {(conditions) => {
                                const code = generateCode(
                                    conditions as RuleGroupType
                                )

                                return (
                                    <>
                                        <Textarea
                                            value={code}
                                            className="min-h-64 font-mono"
                                            placeholder="Vul de voorwaarden in om code te genereren."
                                            readOnly
                                        />

                                        <p className="text-sm text-muted-foreground">
                                            De code wordt automatisch gegenereerd
                                            op basis van de ingestelde voorwaarden.
                                        </p>
                                    </>
                                )
                            }}
                        </form.Subscribe>
                    </div>
                )}
            </form>
        </>
    )
}

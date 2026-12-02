import { useState } from "react"
import { IconPlus, IconTrash } from "@tabler/icons-react"
import type { Question } from "@/types/domain/reference-data"
import { Button } from "@/components/ui/button"
import { SearchableSelect } from "@/components/ui/searchable-select"

type SimulationQuestionFieldsProps = {
    questions: Question[]
    answers: Record<string, string>
    onChange: (answers: Record<string, string>) => void
}

type QuestionRow = {
    id: string
    question: string
}

export function SimulationQuestionFields({questions, answers, onChange,}: SimulationQuestionFieldsProps) {
    const [rows, setRows] = useState<QuestionRow[]>([])

    function addRow() {
        setRows((current) => [
            ...current,
            {
                id: crypto.randomUUID(),
                question: "",
            },
        ])
    }

    function removeRow(row: QuestionRow) {
        const updatedAnswers = { ...answers }

        delete updatedAnswers[row.question]

        onChange(updatedAnswers)

        setRows((current) =>
            current.filter((item) => item.id !== row.id)
        )
    }

    function changeQuestion(row: QuestionRow, question: string) {
        if (row.question === question) return

        const updatedAnswers = { ...answers }

        delete updatedAnswers[row.question]

        onChange(updatedAnswers)

        setRows((current) =>
            current.map((item) =>
                item.id === row.id
                    ? { ...item, question }
                    : item
            )
        )
    }

    function changeAnswer(question: string, answer: string) {
        onChange({
            ...answers,
            [question]: answer,
        })
    }

    if (questions.length === 0) {
        return null
    }

    return (
        <div className="flex min-w-0 flex-col gap-3">
            <h2 className="text-sm font-medium">
                Aanvullende vragen
            </h2>

            {rows.map((row) => {
                const availableQuestions = questions.filter(
                    (question) =>
                        question.key === row.question ||
                        !rows.some(
                            (item) => item.question === question.key
                        )
                )

                const selectedQuestion = questions.find(
                    (question) => question.key === row.question
                )

                return (
                    <div
                        key={row.id}
                        className="flex min-w-0 flex-col gap-3 rounded-md border p-3"
                    >
                        <div className="flex min-w-0 items-center gap-2">
                            <div className="min-w-0 flex-1">
                                <SearchableSelect
                                    options={availableQuestions.map((question) => ({
                                        value: question.key,
                                        label: question.label,
                                        searchTerms: question.key,
                                    }))}
                                    value={row.question}
                                    onChange={(question) =>
                                        changeQuestion(row, question)
                                    }
                                    placeholder="Selecteer een vraag"
                                    searchPlaceholder="Zoek vraag..."
                                />
                            </div>

                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="shrink-0"
                                aria-label="Verwijder vraag"
                                onClick={() => removeRow(row)}
                            >
                                <IconTrash size={16} />
                            </Button>
                        </div>

                        {selectedQuestion && (
                            <SearchableSelect
                                options={selectedQuestion.answers.map((answer) => ({
                                    value: answer.value,
                                    label: answer.label,
                                }))}
                                value={answers[row.question] ?? ""}
                                onChange={(answer) =>
                                    changeAnswer(row.question, answer)
                                }
                                placeholder="Selecteer een antwoord"
                                searchPlaceholder="Zoek antwoord..."
                            />
                        )}
                    </div>
                )
            })}

            <Button
                type="button"
                variant="outline"
                disabled={
                    rows.length >= questions.length ||
                    rows.some((row) => !row.question)
                }
                onClick={addRow}
            >
                <IconPlus size={16} />
                Aanvullende vraag toevoegen
            </Button>
        </div>
    )
}
import { useState } from "react"
import { IconPlus, IconTrash } from "@tabler/icons-react"
import type { Question } from "@/types/domain/reference-data"
import { Button } from "@/components/ui/button"
import { SearchableSelect } from "@/components/ui/searchable-select"
import {filterAvailableAnswers, getAvailableQuestions} from "@/utils/question-dependencies.ts";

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
    const [rows, setRows] = useState<QuestionRow[]>(() =>
        Object.keys(answers).map(question => ({
            id: crypto.randomUUID(),
            question,
        }))
    )
    const availableQuestions = getAvailableQuestions(questions, answers)

    const visibleRows = rows.filter(row =>
        !row.question ||
        availableQuestions.some(question => question.key === row.question)
    )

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

        updateAnswers(updatedAnswers)

        setRows((current) =>
            current.filter((item) => item.id !== row.id)
        )
    }

    function updateAnswers(updatedAnswers: Record<string, string>) {
        const filteredAnswers = filterAvailableAnswers(questions, updatedAnswers)

        const availableKeys = new Set(
            getAvailableQuestions(questions, filteredAnswers).map(question => question.key)
        )

        onChange(filteredAnswers)
        setRows(current =>
            current.filter(row =>
                !row.question || availableKeys.has(row.question)
            )
        )
    }

    function changeQuestion(row: QuestionRow, question: string) {
        if (row.question === question) return

        const updatedAnswers = { ...answers }

        delete updatedAnswers[row.question]

        updateAnswers(updatedAnswers)

        setRows((current) =>
            current.map((item) =>
                item.id === row.id
                    ? { ...item, question }
                    : item
            )
        )
    }

    function changeAnswer(question: string, answer: string) {
        updateAnswers({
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

            {visibleRows.map((row) => {
                const remainingAnswers = { ...answers }
                delete remainingAnswers[row.question]

                const selectableQuestions = getAvailableQuestions(questions, remainingAnswers).filter(
                    question =>
                        question.key === row.question ||
                        !visibleRows.some(item => item.question === question.key)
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
                                    options={selectableQuestions.map((question) => ({
                                        value: question.key,
                                        label: question.label,
                                        searchTerms: question.key,
                                        description: question.dependencies?.length
                                            ? "Vervolgvraag"
                                            : undefined,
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
                    visibleRows.length >= availableQuestions.length ||
                    visibleRows.some(row => !row.question)
                }
                onClick={addRow}
            >
                <IconPlus size={16} />
                Aanvullende vraag toevoegen
            </Button>
        </div>
    )
}
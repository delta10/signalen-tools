import type {Question, QuestionAnswer} from "@/types/domain/reference-data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { IconPlus, IconTrash } from "@tabler/icons-react"
import {getQuestionsDependingOnQuestion} from "@/utils/question-dependencies.ts";
import {Link} from "@tanstack/react-router";

type QuestionAnswerFieldsProps = {
    answers: QuestionAnswer[]
    nextAnswerValue: number
    questions: Question[]
    questionKey?: string
    onChange: (
        answers: QuestionAnswer[],
        nextAnswerValue: number
    ) => void
}

export function QuestionAnswerFields({answers, nextAnswerValue, questions, questionKey, onChange}: QuestionAnswerFieldsProps) {
    function addAnswer() {
        onChange(
            [...answers,
                {
                    value: String(nextAnswerValue),
                    label: "",
                },
            ], nextAnswerValue + 1
        )
    }

    function updateAnswer(value: string, label: string) {
        onChange(
            answers.map(answer =>
                answer.value === value
                    ? { ...answer, label }
                    : answer
            ),
            nextAnswerValue
        )
    }

    function removeAnswer(value: string) {
        onChange(
            answers.filter(answer => answer.value !== value),
            nextAnswerValue
        )
    }

    return (
        <div className="flex flex-col gap-4 border-t pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="font-medium">Antwoordopties:</h3>
                </div>

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addAnswer}
                >
                    <IconPlus />
                    Antwoord toevoegen
                </Button>
            </div>

            {answers.length === 0 && (
                <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                    Nog geen antwoordopties toegevoegd.
                </p>
            )}

            {answers.map((answer, index) => {
                const dependentQuestions = questionKey
                    ? getQuestionsDependingOnQuestion(
                        questionKey,
                        questions,
                        answer.value
                    )
                    : []

                return (
                    <div
                        key={answer.value}
                        className="flex flex-col gap-2"
                    >
                        <div className="flex items-center gap-3">
                <span className="w-6 shrink-0 text-sm text-muted-foreground">
                    {index + 1}.
                </span>

                            <Input
                                value={answer.label}
                                aria-label={`Antwoordoptie ${index + 1}`}
                                onChange={event =>
                                    updateAnswer(
                                        answer.value,
                                        event.target.value
                                    )
                                }
                                placeholder="Vul een antwoordoptie in..."
                            />

                            <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                aria-label={`Antwoord ${index + 1} verwijderen`}
                                onClick={() => removeAnswer(answer.value)}
                            >
                                <IconTrash className="text-destructive" />
                            </Button>
                        </div>

                        {dependentQuestions.length > 0 && (
                            <div className="space-y-1 pl-9 text-sm text-muted-foreground">
                                <p>Vervolgvragen:</p>
                                <ul className="list-disc space-y-1 pl-5">
                                    {dependentQuestions.map(question => (
                                        <li key={question.id}>
                                            <Link
                                                to="/questions/$questionId/edit"
                                                params={{ questionId: String(question.id) }}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="underline underline-offset-2 hover:text-primary"
                                            >
                                                {question.label}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )
            })}
        </div>
    )
}
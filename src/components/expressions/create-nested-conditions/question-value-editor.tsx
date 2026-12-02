import type { ValueEditorProps } from "react-querybuilder"
import type { Question } from "@/types/domain/reference-data"
import type { QuestionRuleValue } from "@/types/forms/create-expression"
import { SearchableSelect } from "@/components/ui/searchable-select"
import { isSupportedQuestion } from "@/utils/questions"

type QuestionValueEditorProps = {
    props: ValueEditorProps
    questions: Question[]
}

const emptyValue: QuestionRuleValue = {
    question: "",
    answer: "",
}

export function QuestionValueEditor({props, questions,}: QuestionValueEditorProps) {
    const value: QuestionRuleValue =
        props.value &&
        typeof props.value === "object" &&
        typeof props.value.question === "string" &&
        typeof props.value.answer === "string"
            ? props.value as QuestionRuleValue
            : emptyValue

    const availableQuestions = questions.filter(isSupportedQuestion)
    const selectedQuestion = availableQuestions.find(
        (question) => question.key === value.question
    )

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">
                    Aanvullende vraag
                </label>

                <SearchableSelect
                    options={availableQuestions.map((question) => ({
                        value: question.key,
                        label: question.label,
                        searchTerms: question.key,
                    }))}
                    value={value.question}
                    onChange={(question) =>
                        props.handleOnChange({
                            question,
                            answer: "",
                        })
                    }
                    placeholder="Selecteer aanvullende vraag"
                    searchPlaceholder="Zoek vraag..."
                    disabled={props.disabled}
                />
            </div>

            {selectedQuestion && (
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">
                        Antwoord
                    </label>

                    <SearchableSelect
                        options={selectedQuestion.answers.map((answer) => ({
                            value: answer.value,
                            label: answer.label,
                        }))}
                        value={value.answer}
                        onChange={(answer) =>
                            props.handleOnChange({
                                ...value,
                                answer,
                            })
                        }
                        placeholder="Selecteer antwoord"
                        searchPlaceholder="Zoek antwoord..."
                        disabled={props.disabled}
                    />
                </div>
            )}
        </div>
    )
}
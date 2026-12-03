import type { ValueEditorProps } from "react-querybuilder"
import type {Category, Question} from "@/types/domain/reference-data"
import type { QuestionRuleValue } from "@/types/forms/create-expression"
import { SearchableSelect } from "@/components/ui/searchable-select"
import { isSupportedQuestion } from "@/utils/questions"
import {getQuestionDependencyDescription} from "@/utils/question-dependencies.ts";

type QuestionValueEditorProps = {
    props: ValueEditorProps
    questions: Question[]
    categories: Category[]
}

const emptyValue: QuestionRuleValue = {
    question: "",
    answer: "",
}

export function QuestionValueEditor({props, questions, categories}: QuestionValueEditorProps) {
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
    const answerOptions = selectedQuestion?.answers.map((answer) => ({
        value: answer.value,
        label: answer.label,
    })) ?? []

    const legacyAnswer = selectedQuestion?.answers.find(
        (answer) => answer.label === value.answer
    )

    if (legacyAnswer && !answerOptions.some((answer) => answer.value === value.answer)) {
        const index = answerOptions.findIndex(
            (answer) => answer.value === legacyAnswer.value
        )

        answerOptions[index] = {
            value: value.answer,
            label: legacyAnswer.label,
        }
    }

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">
                    Aanvullende vraag
                </label>

                <SearchableSelect
                    options={availableQuestions.map((question) => {
                        const categoryNames = categories
                            .filter((category) =>
                                question.categoryIds.includes(category.id)
                            )
                            .map((category) => category.name)

                        return {
                            value: question.key,
                            label: question.label,
                            description: [
                                question.key,
                                ...categoryNames,
                                ...(question.dependencies?.length ? ["Vervolgvraag"] : []),
                            ].join(" · "),
                        }
                    })}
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
            {selectedQuestion && !!selectedQuestion.dependencies?.length && (
                <p className="text-sm text-muted-foreground">
                    Vervolgvraag bij:{" "}
                    {getQuestionDependencyDescription(selectedQuestion, questions)}
                </p>
            )}
            {selectedQuestion && (
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">
                        Antwoord
                    </label>

                    <SearchableSelect
                        options={answerOptions}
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
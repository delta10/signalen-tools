import { FlowCard } from "@/components/routing-simulation/flow-card.tsx"
import { FlowCardField } from "@/components/routing-simulation/flow-card-field.tsx"
import { Handle, type NodeProps, Position } from "@xyflow/react"
import { GoCommentDiscussion } from "react-icons/go"
import { HiOutlineTag } from "react-icons/hi"
import { HiOutlineMapPin } from "react-icons/hi2"
import { MdOutlineQuestionAnswer } from "react-icons/md"
import { useQuestions } from "@/hooks/questions/use-questions"
import {getCategories} from "@/services/categories.tsx";
import {useQuery} from "@tanstack/react-query";

type ReportNodeData = {
    title: string
    category: string
    area: string
    answers: Record<string, string>
}

export function ReportNode({ data }: NodeProps) {
    const nodeData = data as ReportNodeData
    const { data: questions = [] } = useQuestions()
    const { data: categories = [] } = useQuery({queryKey: ["categories"], queryFn: getCategories,})

    const categoryName = categories.find(
        category => String(category.id) === nodeData.category
    )?.name

    const answeredQuestions = Object.entries(nodeData.answers)

    return (
        <>
            <FlowCard
                title={nodeData.title}
                className="rounded-xl border-2 border-green-500 shadow-sm"
            >
                <div className="space-y-4">
                    <FlowCardField
                        icon={<HiOutlineTag className="size-4" />}
                        label="Categorie"
                        value={categoryName ?? nodeData.category}
                    />

                    <FlowCardField
                        icon={<HiOutlineMapPin className="size-4" />}
                        label="Gebied"
                        value={nodeData.area}
                    />

                    {answeredQuestions.map(([key, value]) => {
                        const question = questions.find(
                            (question) => question.key === key
                        )

                        const answer = question?.answers.find(
                            (answer) => answer.value === value
                        )

                        return (
                            <div key={key} className="space-y-2 border-t pt-4">
                                <FlowCardField
                                    icon={<GoCommentDiscussion className="size-4" />}
                                    label="Aanvullende vraag"
                                    value={question?.label ?? key}
                                />
                                <FlowCardField
                                    icon={<MdOutlineQuestionAnswer className="size-4" />}
                                    label="Antwoord"
                                    value={answer?.label ?? value}
                                />
                            </div>
                        )
                    })}
                </div>
            </FlowCard>

            <Handle type="source" position={Position.Right} />
        </>
    )
}

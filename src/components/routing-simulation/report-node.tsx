import { FlowCard } from "@/components/routing-simulation/flow-card.tsx"
import { Handle, type NodeProps, Position } from "@xyflow/react"
import { useQuestions } from "@/hooks/questions/use-questions"

type ReportNodeData = {
    title: string
    category: string
    area: string
    answers: Record<string, string>
}

export function ReportNode({ data }: NodeProps) {
    const nodeData = data as ReportNodeData
    const { data: questions = [] } = useQuestions()

    const answeredQuestions = Object.entries(nodeData.answers)

    return (
        <>
            <FlowCard title={nodeData.title}>
                <div className="space-y-2">
                    <div>
                        Categorie: {nodeData.category}
                    </div>

                    <div>
                        Gebied: {nodeData.area}
                    </div>

                    {answeredQuestions.length > 0 && (
                        <div className="space-y-2 border-t pt-2">
                            <div className="font-medium">
                                Aanvullende vragen
                            </div>

                            {answeredQuestions.map(([key, value]) => {
                                const question = questions.find(
                                    (question) => question.key === key
                                )

                                const answer = question?.answers.find(
                                    (answer) => answer.value === value
                                )

                                return (
                                    <div key={key}>
                                        <div>
                                            {question?.label ?? key}
                                        </div>
                                        <div className="text-muted-foreground">
                                            {answer?.label ?? value}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            </FlowCard>

            <Handle
                type="source"
                position={Position.Right}
            />
        </>
    )
}
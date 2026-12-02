import { Handle, type NodeProps, Position } from "@xyflow/react"
import { GoDash } from "react-icons/go"
import { IoMdCheckmark } from "react-icons/io"
import { FlowCard } from "./flow-card"
import type { SimulationResult } from "@/types/routing-simulations"

type ExpressionNodeData = SimulationResult & {
    isSelected: boolean
}

export function ExpressionNode({ data }: NodeProps) {
    const result = data as ExpressionNodeData

    const borderColor = result.isSelected
        ? "border-green-500"
        : "border-orange-400"
    const status = result.isSelected ? "Gekozen" : "Match, niet gekozen"
    const statusIcon = result.isSelected
        ? <IoMdCheckmark className="size-5" />
        : <GoDash className="size-5" />
    const statusBackground = result.isSelected
        ? "bg-green-100 text-green-700"
        : "bg-amber-100 text-amber-700"

    return (
        <>
            <Handle type="target" position={Position.Left} />
            <FlowCard
                title={
                    <div className="flex items-center gap-3">
                        <span className={`shrink-0 rounded-md p-2 ${statusBackground}`}>
                            {statusIcon}
                        </span>

                        <div className="min-w-0 space-y-1">
                            <p className="wrap-break-word font-semibold">
                                {result.expression.name}
                            </p>
                            <p className="text-xs font-normal text-muted-foreground">
                                {status}
                            </p>
                        </div>
                    </div>
                }
                className={`rounded-xl border-2 bg-card shadow-sm ${borderColor}`}
            >
                <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-muted-foreground">
                        Prioriteit
                    </span>

                    <span className="text-sm font-semibold">
                        {result.order}
                    </span>
                </div>
            </FlowCard>
            <Handle type="source" position={Position.Right} />
        </>
    )
}

import { useState } from "react"
import { IconCheck, IconSelector } from "@tabler/icons-react"
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover"
import {Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,} from "@/components/ui/command"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type SearchableOption = {
    value: string
    label: string
    searchTerms?: string
    description?: string
    disabled?: boolean
}

type SearchableSelectProps = {
    options: SearchableOption[]
    value: string
    onChange: (value: string) => void
    placeholder: string
    searchPlaceholder: string
    disabled?: boolean
    className?: string
    ariaLabel?: string
}

export function SearchableSelect({
                                     options,
                                     value,
                                     onChange,
                                     placeholder,
                                     searchPlaceholder,
                                     disabled = false,
                                     className,
                                     ariaLabel
                                 }: SearchableSelectProps) {
    const [open, setOpen] = useState(false)

    const selectedOption = options.find(
        (option) => option.value === value
    )

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    aria-label={ariaLabel}
                    disabled={disabled}
                    className={cn(
                        "w-full max-w-md min-w-0 justify-between",
                        className
                    )}
                >
                    <span className="truncate">
                        {selectedOption?.label ?? placeholder}
                    </span>
                    <IconSelector size={16} className="shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
                <Command>
                    <CommandInput placeholder={searchPlaceholder} />
                    <CommandList>
                        <CommandEmpty>
                            Geen resultaten gevonden.
                        </CommandEmpty>
                        <CommandGroup>
                            {options.map((option) => (
                                <CommandItem
                                    key={option.value}
                                    value={`${option.label} ${option.searchTerms ?? ""} ${option.description ?? ""}`}
                                    onSelect={() => {
                                        onChange(option.value)
                                        setOpen(false)
                                    }}
                                    disabled={option.disabled}
                                >
                                    <IconCheck
                                        size={16}
                                        className={
                                            value === option.value
                                                ? "opacity-100"
                                                : "opacity-0"
                                        }
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="wrap-break-word">
                                            {option.label}
                                        </div>
                                        {option.description && (
                                            <div className="break-all text-xs text-muted-foreground">
                                                {option.description}
                                            </div>
                                        )}
                                    </div>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}
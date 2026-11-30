import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import _ from 'lodash';
import { Check, ChevronsUpDown } from 'lucide-react';
import { ForwardedRef, forwardRef, Fragment, ReactNode, useEffect, useImperativeHandle, useState } from 'react';

export interface ComboBoxCustomOptionRef {
    getSelectedOption: () => any;
    clearOptions: () => void;
}

type ComboBoxCustomOptionProps = {
    className?: string;
    placeholder?: string;
    defOpen?: boolean;
    options: Array<any>;
    filterItemKey?: string;
    defValue?: string;
    onValueChange?: (value: any) => void;
    error?: string;
    showErrorMessage?: boolean;
    optionComponent?: (item: any) => ReactNode;
    selectedOptionComponent?: (item: any) => ReactNode;
    valueColumn?: string;
    labelColumn?: string;
    closedOnSelect?: boolean;
};

const ComboBoxCustomOption = (
    {
        className,
        placeholder = 'Select',
        defOpen = false,
        options,
        filterItemKey = 'name',
        defValue,
        onValueChange,
        error,
        showErrorMessage = true,
        optionComponent,
        selectedOptionComponent,
        valueColumn = 'id',
        labelColumn = 'name',
        closedOnSelect = true,
    }: ComboBoxCustomOptionProps,
    ref: ForwardedRef<ComboBoxCustomOptionRef>,
): ReactNode => {
    /*** imperative ***/
    useImperativeHandle(ref, () => ({
        getSelectedOption: () => handleGetSelectedOption(),
        clearOptions: () => handleClearOptions(),
    }));

    /*** state ***/
    const [option, setOption] = useState<any>(null);
    const [open, setOpen] = useState(defOpen);
    const [value, setValue] = useState<any>(defValue);

    /*** effect ***/
    useEffect(() => {
        setOption({});
    }, []);

    useEffect(() => {
        setValue(defValue);
    }, [defValue]);

    /*** events ***/
    const handleGetSelectedOption = () => {
        return option;
    };

    const handleClearOptions = () => {
        setValue(null);
        setOption(null);
    };

    return (
        <Fragment>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        className={cn('justify-between', className, error ? 'border-red-500' : '', selectedOptionComponent && 'h-fit')}
                    >
                        {selectedOptionComponent && value ? selectedOptionComponent(option) : value ? option[labelColumn] : placeholder}
                        <ChevronsUpDown className="h-3 w-3 shrink-0 opacity-50" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className={cn('w-(--radix-popover-trigger-width) p-0', className)}>
                    <Command
                        filter={(value: string, search: string) => {
                            if (filterItemKey === 'value') {
                                return _.startsWith(value, search) ? 1 : 0;
                            } else {
                                const filters = _.transform(
                                    options,
                                    (result: string[], value) => {
                                        if (value[filterItemKey].toLowerCase().includes(search.toLowerCase())) {
                                            result.push(value.value);
                                        }
                                    },
                                    [],
                                );

                                return filters.includes(value) ? 1 : 0;
                            }
                        }}
                    >
                        <CommandInput placeholder="Search..." />
                        <CommandList>
                            <CommandEmpty>Not found.</CommandEmpty>
                            <CommandGroup className="p-0">
                                {options.map((option, idx) => (
                                    <CommandItem
                                        key={idx}
                                        value={option[valueColumn]}
                                        onSelect={(selectedValue) => {
                                            // get selected option from data state
                                            const selectedOption = options.find((item) => item[valueColumn] === selectedValue);

                                            // set option
                                            setOption(selectedOption);

                                            // set value
                                            setValue(selectedValue === value ? null : selectedValue);

                                            // if onValueChange is defined then send selected option
                                            if (onValueChange) onValueChange(selectedOption);

                                            // close command list when closedOnSelect if defined
                                            if (closedOnSelect) setOpen(false);
                                        }}
                                    >
                                        {optionComponent ? optionComponent(option) : option[labelColumn]}
                                        <Check className={cn('mr-2 h-4 w-4', value === option[valueColumn] ? 'opacity-100' : 'opacity-0')} />
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
            {error && showErrorMessage && <span className="text-xs text-red-600 dark:text-red-500">{error}</span>}
        </Fragment>
    );
};

export default forwardRef<ComboBoxCustomOptionRef, ComboBoxCustomOptionProps>(ComboBoxCustomOption);

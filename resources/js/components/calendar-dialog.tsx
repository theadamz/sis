import { Calendar } from '@/components/ui/calendar';
import { timeJSFormat } from '@/lib/dateHandler';
import { cn } from '@/lib/utils';
import { SharedPageProps } from '@inertiajs/core';
import { usePage } from '@inertiajs/react';
import { Check, Clock2Icon, X } from 'lucide-react';
import { DateTime } from 'luxon';
import { ForwardedRef, forwardRef, useEffect, useImperativeHandle, useState, type ReactNode } from 'react';
import * as reactDayPickerlocale from 'react-day-picker/locale';
import { Button } from './ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { InputGroup, InputGroupAddon, InputGroupInput } from './ui/input-group';

export interface CalendarDialogRef {
    open: () => void;
    close: () => void;
}

interface CalendarDialogProps {
    className?: string;
    open?: boolean;
    title: string;
    description?: string;
    value?: Date;
    minDate?: Date;
    onSelected?: (date: Date) => void;
    onClosed?: () => void;
    preventInteractionOutside?: boolean;
    onOpen?: () => void;
    onClose?: () => void;
    showCloseButton?: boolean;
    startMonth?: Date;
    endMonth?: Date;
    closeAfterSelect?: boolean;
    useTime?: boolean;
}

const CalendarDialog = (
    {
        open = false,
        preventInteractionOutside = true,
        showCloseButton = true,
        title,
        description,
        value,
        minDate,
        onSelected,
        onClosed,
        onOpen,
        onClose,
        className,
        startMonth,
        endMonth,
        closeAfterSelect = true,
        useTime = false,
    }: CalendarDialogProps,
    ref: ForwardedRef<CalendarDialogRef>,
): ReactNode => {
    const { props } = usePage<SharedPageProps>();

    /*** state ***/
    const [date, setDate] = useState<Date | undefined>(value ?? new Date());
    const [isOpen, setIsOpen] = useState<boolean>(open);

    /*** imperative ***/
    useImperativeHandle(ref, () => ({
        open: () => handleOpen(),
        close: () => handleClose(),
    }));

    /*** effect ***/
    useEffect(() => {
        if (isOpen && onOpen) onOpen();
        if (!isOpen && onClose) onClose();
    }, [isOpen]);

    useEffect(() => {
        value && setDate(value);
        return () => {
            setDate(undefined);
        };
    }, []);

    /*** events ***/
    const handleOpen = () => {
        setIsOpen(true);
    };

    const handleSelected = () => {
        onSelected && date && onSelected(date);
        setDate(date);
        if (closeAfterSelect) {
            setIsOpen(false);
            onClosed && onClosed();
        }
    };

    const handleClose = () => {
        setDate(value);
        setIsOpen(false);
        onClosed && onClosed();
    };

    const handleDateTimeSelected = (value: Date | undefined, type: 'date' | 'time') => {
        if (!value) return;

        if (type === 'date') {
            const dateTime: string =
                DateTime.fromJSDate(value).toFormat('yyyy-MM-dd') + ' ' + DateTime.fromJSDate(date ?? new Date()).toFormat('HH:mm:ss');
            setDate(DateTime.fromSQL(dateTime).toJSDate());
        } else {
            const dateTime: string =
                DateTime.fromJSDate(date ?? new Date()).toFormat('yyyy-MM-dd') + ' ' + DateTime.fromJSDate(value).toFormat('HH:mm:ss');
            setDate(DateTime.fromSQL(dateTime).toJSDate());
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent
                className={cn(className, 'p-4')}
                onInteractOutside={(e) => {
                    if (preventInteractionOutside) e.preventDefault();
                }}
                showCloseButton={showCloseButton}
            >
                <DialogHeader className="border-b px-1 pb-2">
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description && description}</DialogDescription>
                </DialogHeader>
                <Calendar
                    mode="single"
                    captionLayout="dropdown"
                    defaultMonth={date}
                    selected={date}
                    onSelect={(value) => handleDateTimeSelected(value, 'date')}
                    className="w-full p-0"
                    formatters={{
                        formatMonthDropdown(month, _) {
                            return month.toLocaleDateString('id', { month: 'long' });
                        },
                    }}
                    disabled={minDate}
                    locale={reactDayPickerlocale[props.config.locale as keyof typeof reactDayPickerlocale]}
                    startMonth={startMonth}
                    endMonth={endMonth}
                />
                {useTime && (
                    <InputGroup>
                        <InputGroupInput
                            type="time"
                            step={1}
                            defaultValue={timeJSFormat(date ?? new Date())}
                            className="appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
                            onBlur={(e) => {
                                handleDateTimeSelected(DateTime.fromISO(e.target.value).toJSDate(), 'time');
                            }}
                        />
                        <InputGroupAddon>
                            <Clock2Icon className="text-muted-foreground" />
                        </InputGroupAddon>
                    </InputGroup>
                )}
                <DialogFooter className="border-t px-1 pt-2">
                    <div className="flex w-full justify-between">
                        <DialogClose asChild>
                            <Button variant={'secondary'} size={'sm'} onClick={handleClose}>
                                <X className="size-4" />
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button variant={'default'} size={'sm'} onClick={handleSelected}>
                            <Check className="size-4" />
                            Select
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default forwardRef<CalendarDialogRef, CalendarDialogProps>(CalendarDialog);

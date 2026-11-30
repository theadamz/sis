import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DialogTrigger } from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';
import { Label } from './ui/label';

type AlertDialogProps = {
    title?: string;
    description: string | ReactNode;
    onClose?: () => void;
};

interface AlertDialogController {
    show: (props?: AlertDialogProps) => void;
    hide: () => void;
}

let controller: AlertDialogController | null = null;

const AlertDialog = {
    register: (ctrl: AlertDialogController) => {
        controller = ctrl;
    },
    show: (props?: AlertDialogProps) => {
        controller?.show(props);
    },
    hide: () => {
        controller?.hide();
    },
};

const AlertDialogModal = (): ReactNode => {
    const defProps: AlertDialogProps = {
        title: 'Alert',
        description: 'Alert description',
    } as AlertDialogProps;

    /*** componenet state ***/
    const [open, setOpen] = useState<boolean>(false);
    const [props, setProps] = useState<AlertDialogProps>(defProps);

    /*** effects ***/
    useEffect(() => {
        AlertDialog.register({
            show: (props?: AlertDialogProps) => handleShow(props),
            hide: () => handleClose(),
        });
    }, []);

    useEffect(() => {
        if (!open) {
            setProps(defProps);
        }
    }, [open]);

    /*** events ***/
    const handleShow = (newProps?: AlertDialogProps) => {
        // set state
        if (newProps) setProps({ ...props, ...newProps });

        // open modal
        setOpen(true);
    };

    const handleClose = () => {
        // hide modal
        setOpen(false);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="flex max-h-[min(600px,80vh)] flex-col gap-0 p-0 sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
                <DialogHeader className="contents space-y-0 text-left">
                    <DialogTitle className="border-b px-2 py-4">
                        <Label className="text-base">{props.title}</Label>
                    </DialogTitle>
                    <ScrollArea className="flex flex-col overflow-hidden px-2">
                        <DialogDescription>
                            <div className="py-3">{props.description}</div>
                        </DialogDescription>
                    </ScrollArea>
                </DialogHeader>
                <DialogFooter className="border-t px-1 py-2 sm:justify-end">
                    <DialogTrigger asChild>
                        <Button type="button" variant={'outline'} onClick={handleClose}>
                            <X className="size-4" /> Close
                        </Button>
                    </DialogTrigger>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export { AlertDialog, AlertDialogModal };

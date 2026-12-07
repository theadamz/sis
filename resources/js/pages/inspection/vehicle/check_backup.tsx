import { confirmDialog } from '@/components/confirm-dialog';
import { errorDialog } from '@/components/error-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { refactorErrorMessage } from '@/lib/refactorMessages';
import type { BreadcrumbItem } from '@/types';
import { InspectionItemType } from '@/types/enum';
import { PageFlashData, SharedPageProps } from '@inertiajs/core';
import { Deferred, Head, router, useForm, usePage } from '@inertiajs/react';
import { CheckIcon, Loader2, XIcon } from 'lucide-react';
import { ReactNode, useState } from 'react';
import { toast } from 'sonner';

const breadcrumbsData: BreadcrumbItem[] = [
    {
        title: 'Inspection',
    },
    {
        title: 'Vehicles',
        href: route('inspection.vehicle.index'),
    },
    {
        title: 'Inspection Checks',
    },
];

type InputForm = {
    vehicle_inspection: string;
    inspection_vehicle_form_item: string;
    result: { type: InspectionItemType; value: boolean; photo_file?: string };
    remark?: string;
};

interface InspectionVehicleFormItem {
    id: string;
    description: string;
    item_type: InspectionItemType;
    seq: number;
}

interface InspectionVehicleFormSection {
    id: string;
    description: string;
    seq: number;
    is_separate_page: boolean;
    inspection_vehicle_form_items: InspectionVehicleFormItem[];
}

interface InspectionVehicleForm {
    id: string;
    code: string;
    name: string;
    inspection_flow_stage_id: string;
    inspection_flow_stage_code: string;
    inspection_flow_stage_name: string;
    inspection_flow_stage_order: number;
    inspection_flow_id: string;
    inspection_flow_name: string;
    inspection_flow_description: string;
    inspection_category_id: string;
    inspection_category_code: string;
    inspection_category_name: string;
    inspection_vehicle_form_id: string;
    inspection_vehicle_form_use_eta_dest: boolean;
    inspection_vehicle_form_use_ata_dest: boolean;
    inspection_vehicle_form_use_duration: boolean;
    inspection_vehicle_form_sections: any[];
}

interface CheckProps {
    vehicleInspectionId: string;
    inspectionVehicleFormItemId: string;
    inspectionVehicleForm?: InspectionVehicleForm;
}

const Check = ({ vehicleInspectionId, inspectionVehicleFormItemId, inspectionVehicleForm }: CheckProps): ReactNode => {
    const { props } = usePage<SharedPageProps>();

    /*** inertia js ***/
    const { data, setData, post, processing, errors, reset, clearErrors, isDirty } = useForm<Required<InputForm>>({
        vehicle_inspection: vehicleInspectionId,
        inspection_vehicle_form_item: inspectionVehicleFormItemId,
        result: { type: InspectionItemType.SELECT, value: false },
        remark: '',
    });

    /*** state ***/
    const [sectionSeq, setSectionSeq] = useState<number>(1);
    const [itemCheckSeq, setItemCheckSeq] = useState<number>(1);

    /*** events ***/
    const submitForm = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();

        // confirmation
        const confirmation = await confirmDialog.YesNo({
            title: 'Check Vehicle Inspection',
            message: 'Are you sure want to continue? This will generate new inspection document.',
        });
        if (!confirmation) return;

        post(route('inspection.vehicle.check.store'), {
            onFlash: (flash: PageFlashData) => {
                if (flash.toast) toast.success(flash.toast.title, { description: flash.toast.message });
            },
            onError: async (errors) => {
                if (errors.error) {
                    errorDialog.show({
                        message: errors.error,
                    });
                } else {
                    toast.warning('Warning', { description: refactorErrorMessage(errors) });
                }
            },
            preserveState: true,
        });
    };

    const handleCancel = async () => {
        if (isDirty) {
            // confirmation
            const confirmation = await confirmDialog.YesNo({
                message: `Are you sure want to cancel changes?`,
                ConfirmButtonvariant: 'normal',
            });
            if (!confirmation) return;
        }

        router.visit(route('inspection.vehicle.index'), {
            replace: true,
        });
    };

    return (
        <>
            <Head title="Check Vehicle Inspection" />

            {/* main content */}
            <form onSubmit={submitForm} className="mx-auto w-full p-4">
                <Deferred
                    data={['inspectionVehicleForm']}
                    fallback={
                        <Card className="w-full">
                            <CardHeader>
                                <div className="mb-2 flex items-center justify-between">
                                    <Skeleton className="h-4 w-1/3" />
                                    <Skeleton className="h-4 w-16" />
                                </div>
                                <Skeleton className="h-4 w-2/3" />
                            </CardHeader>
                            <CardContent>
                                <Skeleton className="aspect-video w-full" />
                            </CardContent>
                        </Card>
                    }
                >
                    <FieldSet>
                        <FieldLegend className="mb-2 flex w-full items-center justify-between">
                            <span>{inspectionVehicleForm?.name}</span>
                            <Field className="w-xs">
                                <div className="flex justify-between">
                                    <Label htmlFor="progress" className="text-muted-foreground">
                                        Section : {sectionSeq} / {inspectionVehicleForm?.inspection_vehicle_form_sections.length}
                                    </Label>
                                    <Label className="text-muted-foreground">66%</Label>
                                </div>
                                <Progress className="h-2" id="progress" value={66} />
                            </Field>
                        </FieldLegend>
                        <FieldDescription>{inspectionVehicleForm?.code}</FieldDescription>
                        <FieldGroup className="grid gap-4">
                            <Field>
                                <FieldLabel>{inspectionVehicleForm?.name}</FieldLabel>
                            </Field>
                            <Field>
                                <FieldLabel>Seal No.</FieldLabel>
                                <Input
                                    id="seal_no"
                                    name="seal_no"
                                    type="text"
                                    placeholder="Seal No."
                                    maxLength={100}
                                    // onChange={(e) => setData('seal_no', e.target.value)}
                                    // value={data.seal_no}
                                    // error={errors.seal_no}
                                />
                            </Field>
                            <Field orientation={'horizontal'} className="justify-between pt-5">
                                <Button type="button" disabled={processing} variant={'warning'} onClick={handleCancel}>
                                    <XIcon className="size-4" />
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={processing} variant={'success'}>
                                    {processing ? <Loader2 className="size-4 animate-spin" /> : <CheckIcon className="size-4" />}
                                    Continue
                                </Button>
                            </Field>
                        </FieldGroup>
                    </FieldSet>
                </Deferred>
            </form>
        </>
    );
};

Check.breadcrumbs = breadcrumbsData;
export default Check;

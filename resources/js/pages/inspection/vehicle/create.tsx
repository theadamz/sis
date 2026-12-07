import CalendarDialog, { CalendarDialogRef } from '@/components/calendar-dialog';
import ComboBoxCustomOption from '@/components/combo-box-custom-option';
import { ComboBoxGateOption, ComboBoxGateOptionSelected } from '@/components/combo-box-templates/gate';
import { confirmDialog } from '@/components/confirm-dialog';
import DialogContainer, { DialogContainerRef } from '@/components/dialog-container';
import { errorDialog } from '@/components/error-dialog';
import { loadingDialog } from '@/components/loading-dialog';
import { Spinner } from '@/components/spinner';
import TooltipWrapper from '@/components/tooltip';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSeparator, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputLOV } from '@/components/ui/input-lov';
import { Label } from '@/components/ui/label';
import { LovRegisteredVehicleColumns } from '@/datatables/columns/lov-registered-vehicle-columns';
import DataTablePaginationAjax, { DataTablePaginationAjaxRef } from '@/datatables/components/data-table-pagination-ajax';
import { dateJSToFormat } from '@/lib/dateHandler';
import { refactorErrorMessage } from '@/lib/refactorMessages';
import type { BreadcrumbItem, Gate, RegisteredVehicle } from '@/types';
import { ActionForm } from '@/types/enum';
import { PageFlashData, SharedPageProps } from '@inertiajs/core';
import { Deferred, Head, router, useForm, usePage } from '@inertiajs/react';
import { Calendar1, CheckIcon, Loader2, PlusCircle, XIcon } from 'lucide-react';
import { DateTime } from 'luxon';
import { ReactNode, useRef, useState } from 'react';
import { toast } from 'sonner';
import FormInput from '../registered-vehicle/form';

const breadcrumbsData: BreadcrumbItem[] = [
    {
        title: 'Inspection',
    },
    {
        title: 'Vehicles',
        href: route('inspection.vehicle.create'),
    },
    {
        title: 'Create',
    },
];

type InputForm = {
    inspection_form: string;
    gate: string;
    container_no?: string;
    seal_no?: string;
    registered_vehicle: string;
    registered_vehicle_reg_no: string;
    driver_id_no: string;
    driver_name: string;
    driver_phone_no: string;
    arrival_time: Date;
    duration_start?: Date;
    duration_end?: Date;
    remark?: string;
    coordinate_start: any;
};

interface InspectionFormVehicle {
    id: string;
    code: string;
    name: string;
    inspection_vehicle_form_id: string;
    use_eta_dest: boolean;
    use_ata_dest: boolean;
    use_duration: boolean;
    total_sections: number;
    total_items: number;
    stage: string;
    flow: string;
    category: string;
}

interface CreateProps {
    inspectionForm: InspectionFormVehicle;
    gates?: Array<Gate>;
    vehicleOwnerships: Array<{ value: string; label: string }>;
}

const Create = ({ gates, inspectionForm, vehicleOwnerships }: CreateProps): ReactNode => {
    const { props } = usePage<SharedPageProps>();

    /*** inertia js ***/
    const { data, setData, post, processing, errors, reset, clearErrors, isDirty } = useForm<Required<InputForm>>({
        inspection_form: inspectionForm.id,
        gate: '',
        container_no: '',
        seal_no: '',
        registered_vehicle: '',
        registered_vehicle_reg_no: '',
        driver_id_no: '',
        driver_name: '',
        driver_phone_no: '',
        arrival_time: new Date(),
        duration_start: new Date(),
        duration_end: new Date(),
        remark: '',
        coordinate_start: {},
    });

    /*** references ***/
    const lovDialogRegisteredVehicle = useRef<DialogContainerRef>(null);
    const lovDataTableRegisterdVehicle = useRef<DataTablePaginationAjaxRef>(null);
    const vehicleRegistrationForm = useRef<DialogContainerRef>(null);
    const arrivalTimeCalendar = useRef<CalendarDialogRef>(null);

    const [registeredVehicle, setRegisteredVehicle] = useState<RegisteredVehicle | null>(null);

    /*** events ***/
    const submitForm = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();

        // confirmation
        const confirmation = await confirmDialog.YesNo({
            title: 'Create Vehicle Inspection',
            message: 'Are you sure want to continue? This will generate new inspection document.',
        });
        if (!confirmation) return;

        // show progress
        loadingDialog.show();

        post(route('inspection.vehicle.store'), {
            onFlash: (flash: PageFlashData) => {
                loadingDialog.hide();
                if (flash.toast) toast.success(flash.toast.title, { description: flash.toast.message });
            },
            onError: async (errors) => {
                loadingDialog.hide();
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

    const handleLOVRowSelected = (data: RegisteredVehicle): void => {
        setData('registered_vehicle', data.id);
        setData('registered_vehicle_reg_no', data.reg_no);
        setRegisteredVehicle(data);
        lovDialogRegisteredVehicle.current?.close();
    };

    const handleNewRegisteredVehicle = (data: RegisteredVehicle) => {
        setData('registered_vehicle', data.id);
        setData('registered_vehicle_reg_no', data.reg_no);
        vehicleRegistrationForm.current?.close();
    };

    const handleArrivalTime = (value: string) => {
        const dateInput = DateTime.fromFormat(value, `${props.config.date_format} HH:mm:ss`);
        if (!dateInput.isValid) return;
        setData('arrival_time', dateInput.toJSDate());
    };

    return (
        <>
            <Head title="Create Vehicle Inspection" />

            {/* main content */}
            <form onSubmit={submitForm} className="mx-auto w-full p-4">
                <div className="grid grid-cols-3 gap-4">
                    <FieldSet>
                        <FieldLegend>Vehicle Information</FieldLegend>
                        <FieldSeparator className="h-2" />
                        <FieldGroup className="grid gap-4">
                            <Field>
                                <FieldLabel>
                                    Gate / Check Point<Label className="text-red-500">*</Label>
                                </FieldLabel>
                                <Deferred data={['gates']} fallback={<Spinner />}>
                                    <ComboBoxCustomOption
                                        className="min-w-full"
                                        placeholder="Select Gate"
                                        defValue={data.gate}
                                        onValueChange={(value: Gate) => setData('gate', value.id)}
                                        options={gates ?? []}
                                        error={errors.gate}
                                        optionComponent={ComboBoxGateOption}
                                        selectedOptionComponent={ComboBoxGateOptionSelected}
                                    />
                                </Deferred>
                            </Field>
                            <Field>
                                <FieldLabel>
                                    Vehicle Registration / License Plate <Label className="text-red-500">*</Label>
                                </FieldLabel>
                                <div className="flex space-x-2">
                                    <div className="flex-auto">
                                        <InputLOV
                                            className="w-full"
                                            id="registered_vehicle"
                                            type="text"
                                            valueDisplay={data.registered_vehicle_reg_no}
                                            placeholder="Pick from list or register new vehicle"
                                            error={errors.registered_vehicle}
                                            onSearchClick={() => lovDialogRegisteredVehicle.current?.open()}
                                        />
                                    </div>
                                    <TooltipWrapper caption={`Register new vehicle`}>
                                        <Button
                                            type="button"
                                            variant={'outline'}
                                            size={'icon'}
                                            className="flex-none"
                                            onClick={() => vehicleRegistrationForm.current?.open()}
                                        >
                                            <PlusCircle />
                                        </Button>
                                    </TooltipWrapper>
                                </div>
                                {registeredVehicle && (
                                    <div className="flex space-x-2 pt-1 text-xs">
                                        <Badge variant={'outline'}>{registeredVehicle.ownership}</Badge>
                                        {registeredVehicle.registered_for && <Badge variant={'outline'}>{registeredVehicle.registered_for}</Badge>}
                                    </div>
                                )}
                            </Field>
                            <Field>
                                <FieldLabel>
                                    Arrival Time (Date) <Label className="text-red-500">*</Label>
                                </FieldLabel>
                                <ButtonGroup>
                                    <Input
                                        id="arrival_time"
                                        name="arrival_time"
                                        type="text"
                                        placeholder="dd/MM/yyyy HH:mm:ss"
                                        maxLength={19}
                                        readOnly
                                        value={dateJSToFormat(data.arrival_time, `${props.config.date_format} HH:mm:ss`)}
                                        error={errors.arrival_time}
                                        onBlur={(e) => handleArrivalTime(e.target.value)}
                                    />
                                    <Button type="button" size={'icon'} variant={'outline'} onClick={() => arrivalTimeCalendar.current?.open()}>
                                        <Calendar1 className="text-muted-foreground" />
                                    </Button>
                                </ButtonGroup>
                            </Field>
                            <Field>
                                <FieldLabel>Container No.</FieldLabel>
                                <Input
                                    id="container_no"
                                    name="container_no"
                                    type="text"
                                    placeholder="Container No."
                                    maxLength={100}
                                    onChange={(e) => setData('container_no', e.target.value)}
                                    value={data.container_no}
                                    error={errors.container_no}
                                />
                            </Field>
                            <Field>
                                <FieldLabel>Seal No.</FieldLabel>
                                <Input
                                    id="seal_no"
                                    name="seal_no"
                                    type="text"
                                    placeholder="Seal No."
                                    maxLength={100}
                                    onChange={(e) => setData('seal_no', e.target.value)}
                                    value={data.seal_no}
                                    error={errors.seal_no}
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
                    <FieldSet>
                        <FieldLegend>Driver Information</FieldLegend>
                        <FieldSeparator className="h-2" />
                        <FieldGroup className="grid gap-4">
                            <Field>
                                <FieldLabel>
                                    Driver Name <Label className="text-red-500">*</Label>
                                </FieldLabel>
                                <Input
                                    id="driver_name"
                                    name="driver_name"
                                    type="text"
                                    placeholder="Driver Name"
                                    required
                                    maxLength={100}
                                    onChange={(e) => setData('driver_name', e.target.value.toUpperCase())}
                                    value={data.driver_name}
                                    error={errors.driver_name}
                                />
                            </Field>
                            <Field>
                                <FieldLabel>
                                    Driver Identity <Label className="text-red-500">*</Label>
                                </FieldLabel>
                                <Input
                                    id="driver_id_no"
                                    name="driver_id_no"
                                    type="text"
                                    placeholder="Driver Identity"
                                    required
                                    maxLength={100}
                                    onChange={(e) => setData('driver_id_no', e.target.value.toUpperCase())}
                                    value={data.driver_id_no}
                                    error={errors.driver_id_no}
                                />
                                <FieldDescription className="text-xs">Identity Card / Passport / Driver's license </FieldDescription>
                            </Field>
                            <Field>
                                <FieldLabel>
                                    Driver Phone Number <Label className="text-red-500">*</Label>
                                </FieldLabel>
                                <Input
                                    id="driver_phone_no"
                                    name="driver_phone_no"
                                    type="tel"
                                    placeholder="Driver Phone Number"
                                    required
                                    maxLength={20}
                                    onChange={(e) => setData('driver_phone_no', e.target.value.toUpperCase())}
                                    value={data.driver_phone_no}
                                    error={errors.driver_phone_no}
                                />
                            </Field>
                        </FieldGroup>
                    </FieldSet>
                    <FieldSet>
                        <FieldLegend>Inspection Form Information</FieldLegend>
                        <FieldSeparator className="h-2" />
                        <FieldGroup className="grid gap-4">
                            <div className="grid grid-cols-2 gap-4">
                                <Field>
                                    <FieldLabel>Form Code</FieldLabel>
                                    <FieldDescription>{inspectionForm.code}</FieldDescription>
                                </Field>
                                <Field>
                                    <FieldLabel>Form Name</FieldLabel>
                                    <FieldDescription>{inspectionForm.name}</FieldDescription>
                                </Field>
                                <Field>
                                    <FieldLabel>Total Sections</FieldLabel>
                                    <FieldDescription>{inspectionForm.total_sections}</FieldDescription>
                                </Field>
                                <Field>
                                    <FieldLabel>Total Items</FieldLabel>
                                    <FieldDescription>{inspectionForm.total_items}</FieldDescription>
                                </Field>
                            </div>
                            <FieldSeparator />
                            <div className="grid grid-cols-2 gap-4">
                                <Field>
                                    <FieldLabel>Inspection Category</FieldLabel>
                                    <FieldDescription>{inspectionForm.category}</FieldDescription>
                                </Field>
                                <Field>
                                    <FieldLabel>Inspection Flow</FieldLabel>
                                    <FieldDescription>{inspectionForm.flow}</FieldDescription>
                                </Field>
                                <Field>
                                    <FieldLabel>Insepction Stage</FieldLabel>
                                    <FieldDescription>{inspectionForm.stage}</FieldDescription>
                                </Field>
                            </div>
                            <div className="grid grid-cols-3"></div>
                            <FieldSeparator />
                            <Field>
                                <FieldLabel>Need Estimation Time Arrival (ETA) at destination</FieldLabel>
                                <FieldDescription>{inspectionForm.use_eta_dest ? 'Yes' : 'No'}</FieldDescription>
                            </Field>
                            <Field>
                                <FieldLabel>Need Actual Time Arrival (ATA) at destination</FieldLabel>
                                <FieldDescription>{inspectionForm.use_ata_dest ? 'Yes' : 'No'}</FieldDescription>
                            </Field>
                            <Field>
                                <FieldLabel>Need Duration Start & End</FieldLabel>
                                <FieldDescription>{inspectionForm.use_duration ? 'Yes' : 'No'}</FieldDescription>
                            </Field>
                        </FieldGroup>
                    </FieldSet>
                </div>
            </form>

            {/* calendar arrival time */}
            <CalendarDialog
                ref={arrivalTimeCalendar}
                title="Arrival Time (Date)"
                value={data.arrival_time}
                className="w-xs"
                startMonth={DateTime.now().minus({ month: 1 }).toJSDate()}
                endMonth={DateTime.now().plus({ month: 1 }).toJSDate()}
                onSelected={(value) => setData('arrival_time', value)}
                useTime
            />

            {/* lov - registered vehicle */}
            <DialogContainer title="Registered Vehicle List" ref={lovDialogRegisteredVehicle} className="md:min-w-4xl">
                <DataTablePaginationAjax
                    pagingType="simple"
                    url={route('dt.inspectionn.vehicle.registered-vehicle')}
                    ref={lovDataTableRegisterdVehicle}
                    columnDefs={LovRegisteredVehicleColumns}
                    containerClass="rounded-sm border"
                    scrollAreaClass="md:h-[425px]"
                    rowId="id"
                    onCancel={() => lovDialogRegisteredVehicle.current?.close()}
                    onRowSelected={handleLOVRowSelected}
                />
            </DialogContainer>

            {/* Register new vehicle only */}
            <DialogContainer title={'Register Vehicle'} ref={vehicleRegistrationForm} className="min-w-3xl" showCloseButton={false}>
                <FormInput
                    vehicleOwnerships={vehicleOwnerships}
                    onFormClosed={() => vehicleRegistrationForm.current?.close()}
                    onCreated={(data: RegisteredVehicle) => handleNewRegisteredVehicle(data)}
                    action={ActionForm.create}
                    asPopUp={true}
                />
            </DialogContainer>
        </>
    );
};

Create.breadcrumbs = breadcrumbsData;
export default Create;

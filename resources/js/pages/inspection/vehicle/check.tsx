import CalendarDialog, { CalendarDialogRef } from '@/components/calendar-dialog';
import { confirmDialog } from '@/components/confirm-dialog';
import { errorDialog } from '@/components/error-dialog';
import InputError from '@/components/input-error';
import { loadingDialog } from '@/components/loading-dialog';
import { Spinner } from '@/components/spinner';
import TooltipWrapper from '@/components/tooltip';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { dateJSToFormat } from '@/lib/dateHandler';
import { refactorErrorMessage } from '@/lib/refactorMessages';
import { cn, convertImageToFormat, fileToBase64 } from '@/lib/utils';
import type { BreadcrumbItem, VehicleInspection, VehicleInspectionItemCheck, VehicleInspectionItemCheckResult } from '@/types';
import { InspectionItemType } from '@/types/enum';
import { PageFlashData, SharedPageProps } from '@inertiajs/core';
import { Deferred, Head, router, useForm, usePage } from '@inertiajs/react';
import { AlertTriangle, Calendar1, Camera, Car, CheckCircle, CheckCircle2, ChevronLeft, ChevronRight, Dot, ImageOff, XCircle } from 'lucide-react';
import { DateTime } from 'luxon';
import { ReactNode, useEffect, useRef, useState } from 'react';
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
    result: VehicleInspectionItemCheckResult;
    result_picture?: string;
    remark?: string;
    remove_picture: boolean;
};

type InputFormAdditionalFlag = {
    eta_to_dest?: Date;
    ata_to_dest?: Date;
    duration_start?: Date;
    duration_end?: Date;
};

interface InspectionVehicleFormItemCheck {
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
    inspection_vehicle_form_item_checks: InspectionVehicleFormItemCheck[];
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

interface AdditionalFlagAnswer {
    eta_to_dest?: Date;
    ata_to_dest?: Date;
    duration_start?: Date;
    duration_end?: Date;
}

interface CheckProps {
    vehicleInspectionId: string;
    vehicleInspection?: VehicleInspection;
    inspectionVehicleForm?: InspectionVehicleForm;
    itemCheckAnswer?: VehicleInspectionItemCheck;
    additionalFlagAnswer?: AdditionalFlagAnswer;
}

const Check = ({ vehicleInspectionId, vehicleInspection, inspectionVehicleForm, itemCheckAnswer, additionalFlagAnswer }: CheckProps): ReactNode => {
    const { props } = usePage<SharedPageProps>();

    /*** inertia js ***/
    const { data, setData, post, processing, errors, progress, reset, isDirty } = useForm<Required<InputForm>>({
        vehicle_inspection: vehicleInspectionId,
        inspection_vehicle_form_item: '',
        result: { type: InspectionItemType.SELECT, value: 'PASS' },
        result_picture: '',
        remark: '',
        remove_picture: false,
    });

    const additionalFlag = useForm<InputFormAdditionalFlag>({
        eta_to_dest: additionalFlagAnswer?.eta_to_dest ? additionalFlagAnswer.eta_to_dest : undefined,
        ata_to_dest: additionalFlagAnswer?.ata_to_dest ? additionalFlagAnswer.ata_to_dest : undefined,
        duration_start: additionalFlagAnswer?.duration_start ? additionalFlagAnswer.duration_start : undefined,
        duration_end: additionalFlagAnswer?.duration_end ? additionalFlagAnswer.duration_end : undefined,
    });

    /*** state ***/
    const [currentSection, setCurrentSection] = useState<InspectionVehicleFormSection>();
    const [currentSectionIndex, setCurrentSectionIndex] = useState<number>(1);
    // const [currentSectionIndex, setCurrentSectionIndex] = useState<number>(3);
    const [currentItemCheck, setCurrentItemCheck] = useState<InspectionVehicleFormItemCheck>();
    const [currentItemCheckIndex, setCurrentItemCheckIndex] = useState<number>(1);
    // const [currentItemCheckIndex, setCurrentItemCheckIndex] = useState<number>(17);
    const [picturePreview, setPicturePreview] = useState<string>();
    const [isRetriving, setIsRetriving] = useState<boolean>(true);
    const [isAdditionalFlagMode, setIsAdditionalFlagMode] = useState<boolean>(false);
    const [showAdditionalFlagForm, setShowAdditionalFlagForm] = useState<boolean>(false);

    /*** references ***/
    const ETADestionationCalendar = useRef<CalendarDialogRef>(null);
    const DurationStartCalendar = useRef<CalendarDialogRef>(null);
    const DurarationEndCalendar = useRef<CalendarDialogRef>(null);

    /*** effect ***/
    useEffect(() => {
        if (!vehicleInspection) return;
        breadcrumbsData.push({
            title: vehicleInspection.inspection_no,
        });
    }, [vehicleInspection]);

    useEffect(() => {
        if (currentSection === undefined && inspectionVehicleForm) {
            const getCurrentSection: InspectionVehicleFormSection = inspectionVehicleForm.inspection_vehicle_form_sections[currentSectionIndex - 1];
            setCurrentSection(getCurrentSection);
            setCurrentItemCheck(getCurrentSection.inspection_vehicle_form_item_checks[currentItemCheckIndex - 1]);
        }
    }, [inspectionVehicleForm]);

    useEffect(() => {
        if (!currentItemCheck) return;
        setData('inspection_vehicle_form_item', currentItemCheck.id);
        setTimeout(() => {
            checkAnswer();
        }, 300);
    }, [currentItemCheck]);

    useEffect(() => {
        if (!itemCheckAnswer) return;

        setData('result.value', itemCheckAnswer.result.value);
        setData('result.type', itemCheckAnswer.result.type);
        setData('remark', itemCheckAnswer.remark ? itemCheckAnswer.remark : '');
        if (itemCheckAnswer.result.picture) {
            const pictureURL = route('content.path', { path: itemCheckAnswer.result.picture as string });
            setData('result.picture', pictureURL);
            setPicturePreview(pictureURL);
        }
        setData('remove_picture', false);
    }, [itemCheckAnswer]);

    /*** events ***/
    const progressPercentage = Math.round(
        (currentSectionIndex / (inspectionVehicleForm ? inspectionVehicleForm.inspection_vehicle_form_sections.length : 0)) * 100,
    );

    const checkAnswer = () => {
        if (!currentItemCheck) return;

        router.visit(route('inspection.vehicle.check', { vehicleInspectionId: vehicleInspectionId }), {
            method: 'get',
            data: {
                inspection_vehicle_form_item: currentItemCheck.id,
            },
            only: ['itemCheckAnswer'],
            preserveUrl: true,
            preserveState: true,
            onSuccess: () => {
                setIsRetriving(false);
            },
            onError: () => {
                setIsRetriving(false);
            },
        });
    };

    const handleNext = () => {
        if (isAdditionalFlagMode) {
            handleFinish();
        } else {
            post(route('inspection.vehicle.check.store', { vehicleInspectionId: vehicleInspectionId }), {
                onSuccess: handleGoToNextItemCheck,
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
                    setIsRetriving(false);
                },
                preserveState: true,
                preserveUrl: true,
                only: [],
            });
        }
    };

    const handlePrev = () => {
        if (!currentSection) return;
        if (!inspectionVehicleForm) return;
        setIsRetriving(true);

        if (currentItemCheckIndex === 1) {
            const getPrevSection: InspectionVehicleFormSection = inspectionVehicleForm.inspection_vehicle_form_sections[currentSectionIndex - 1 - 1];
            setCurrentSection(getPrevSection);
            setCurrentSectionIndex((prev) => prev - 1);
            setCurrentItemCheck(getPrevSection.inspection_vehicle_form_item_checks[getPrevSection.inspection_vehicle_form_item_checks.length - 1]);
            setCurrentItemCheckIndex(getPrevSection.inspection_vehicle_form_item_checks.length);
        } else {
            if (!isAdditionalFlagMode) {
                setCurrentItemCheck(currentSection.inspection_vehicle_form_item_checks[currentItemCheckIndex - 1 - 1]);
                setCurrentItemCheckIndex((prev) => prev - 1);
            } else {
                checkAnswer();
            }
        }

        setIsAdditionalFlagMode(false);
        setShowAdditionalFlagForm(false);
        reset();
    };

    const handleGoToNextItemCheck = () => {
        if (!currentSection) return;
        if (!inspectionVehicleForm) return;
        setIsRetriving(true);

        if (
            currentSectionIndex >= inspectionVehicleForm.inspection_vehicle_form_sections.length &&
            currentItemCheckIndex >= currentSection.inspection_vehicle_form_item_checks.length
        ) {
            const lastIndexSection = inspectionVehicleForm.inspection_vehicle_form_sections.length;
            const getNextSection: InspectionVehicleFormSection = inspectionVehicleForm.inspection_vehicle_form_sections[lastIndexSection - 1];
            const lastIndexItemCheck = getNextSection.inspection_vehicle_form_item_checks.length;
            setCurrentSection(getNextSection);
            setCurrentSectionIndex(lastIndexSection);
            setCurrentItemCheck(getNextSection.inspection_vehicle_form_item_checks[lastIndexItemCheck - 1]);
            setCurrentItemCheckIndex(lastIndexItemCheck);

            handleGoToAdditionalFlag();
            return;
        }

        if (currentItemCheckIndex === currentSection.inspection_vehicle_form_item_checks.length) {
            const getNextSection: InspectionVehicleFormSection = inspectionVehicleForm.inspection_vehicle_form_sections[currentSectionIndex - 1 + 1];
            setCurrentSection(getNextSection);
            setCurrentSectionIndex((prev) => prev + 1);
            setCurrentItemCheck(getNextSection.inspection_vehicle_form_item_checks[0]);
            setCurrentItemCheckIndex(1);
        } else {
            setCurrentItemCheck(currentSection.inspection_vehicle_form_item_checks[currentItemCheckIndex - 1 + 1]);
            setCurrentItemCheckIndex((prev) => prev + 1);
        }

        reset();
    };

    const handleGoToAdditionalFlag = () => {
        if (!inspectionVehicleForm) return;
        setIsRetriving(true);

        let show = false;
        if (!inspectionVehicleForm.inspection_vehicle_form_use_eta_dest) show = true;
        if (!inspectionVehicleForm.inspection_vehicle_form_use_duration) show = true;
        setIsAdditionalFlagMode(show);
        setShowAdditionalFlagForm(show);

        if (show) {
            router.visit(route('inspection.vehicle.check', { vehicleInspectionId: vehicleInspectionId }), {
                only: ['additionalFlagAnswer'],
                preserveUrl: true,
                preserveState: true,
                onSuccess: () => {
                    setIsRetriving(false);
                },
                onError: () => {
                    setIsRetriving(false);
                },
            });
        } else {
            setIsRetriving(false);
        }
    };

    const handleFinish = async () => {
        // confirmation
        const confirmation = await confirmDialog.YesNo({
            title: 'Finishing Inspection Checks',
            message: 'Are you sure want to continue?',
        });
        if (!confirmation) return;

        loadingDialog.show();

        additionalFlag.post(route('inspection.vehicle.check.store-additional-flag', { vehicleInspectionId: vehicleInspectionId }), {
            onSuccess: () => {
                loadingDialog.hide();
            },
            onError: () => {
                loadingDialog.hide();
            },
        });
    };

    const handleGetPicture = async (e: React.ChangeEvent<HTMLInputElement, HTMLInputElement>) => {
        if (!e.target.files) return;

        loadingDialog.show({ title: 'Compressing image', message: 'Please wait while compressing image' });

        // convert to webp
        const targetFile = e.target.files[0];
        const newTargetFileFormat = await convertImageToFormat(targetFile);
        setData('result.picture', newTargetFileFormat);

        // convert to base64 for preview
        const targetFileBase64 = await fileToBase64(newTargetFileFormat);
        setPicturePreview(targetFileBase64);

        setData('remove_picture', false);

        loadingDialog.hide();
    };

    return (
        <>
            <Head title="Check Vehicle Inspection" />

            {/* main content */}
            <form className="mx-auto flex w-full flex-1 flex-col">
                {/* vehicle identity */}
                <div className="sticky top-20 z-10 border-b border-slate-200 bg-white">
                    <Deferred
                        data={['vehicleInspection']}
                        fallback={
                            <div className="mx-auto max-w-xl space-y-3 px-4 py-3">
                                <Skeleton className="h-5" />
                                <Skeleton className="h-5" />
                            </div>
                        }
                    >
                        {vehicleInspection && inspectionVehicleForm && (
                            <div className="mx-auto max-w-xl space-y-3 px-4 py-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex flex-1 items-center gap-2.5">
                                        <div className="rounded-lg bg-slate-900 p-2 text-white">
                                            <Car className="h-5 w-5" />
                                        </div>
                                        <div className="flex flex-1 flex-col">
                                            <div className="flex items-center gap-2">
                                                <div className="flex flex-1 items-center justify-between">
                                                    <div className="flex flex-row">
                                                        <h1 className="text-base font-bold tracking-tight text-slate-900">
                                                            {vehicleInspection.registered_vehicle_reg_no}
                                                        </h1>
                                                        <Badge variant="secondary" className="text-xs font-normal">
                                                            {inspectionVehicleForm.inspection_category_name}
                                                        </Badge>
                                                    </div>
                                                    <Label>{vehicleInspection.inspection_no}</Label>
                                                </div>
                                            </div>
                                            <p className="flex items-center text-xs text-slate-500">
                                                Driver : {vehicleInspection.driver_name} <Dot /> Gate Utama (
                                                {vehicleInspection.inspection_flow_stage_name})
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* PROGRESS BAR */}
                                <div className="space-y-1.5">
                                    <div className="flex justify-between text-xs font-medium text-slate-600">
                                        <span>
                                            {`Section ${currentSectionIndex} of ${inspectionVehicleForm.inspection_vehicle_form_sections.length}`}
                                        </span>
                                        <span>{progressPercentage}%</span>
                                    </div>
                                    <Progress value={progressPercentage} className="h-2" />
                                </div>
                            </div>
                        )}
                    </Deferred>
                </div>

                <div className={cn(isAdditionalFlagMode ? 'hidden' : 'mx-auto flex min-h-full w-full max-w-xl flex-1 flex-col justify-center py-3')}>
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
                        {inspectionVehicleForm && (
                            <Card className="border-slate-200 shadow-sm">
                                <CardHeader className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-medium text-slate-400">
                                            Check : {currentItemCheckIndex} /{' '}
                                            {currentSection && currentSection.inspection_vehicle_form_item_checks.length}
                                        </span>
                                    </div>
                                    <CardTitle className="pt-1 text-xl leading-snug">{currentSection && currentSection.description}</CardTitle>
                                    <CardDescription className="text-sm leading-relaxed text-slate-600">
                                        {currentItemCheck && currentItemCheck.description}
                                    </CardDescription>
                                </CardHeader>
                                <Separator />
                                <CardContent className="space-y-5">
                                    {processing && <Spinner message="Saving your progress..." />}
                                    {isRetriving && <Spinner message="Retriving your progress..." />}

                                    {/* Inspection check */}
                                    <div className={cn(processing || isRetriving ? 'hidden' : 'space-y-2.5')}>
                                        <Label className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Inspection Result</Label>
                                        <div className="grid grid-cols-1 gap-2.5 pt-5 sm:grid-cols-3">
                                            {/* PASS BUTTON */}
                                            <TooltipWrapper caption={`Normal condition & meet the standards`}>
                                                <button
                                                    type="button"
                                                    onClick={() => setData('result.value', 'PASS')}
                                                    className={`flex items-center justify-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all sm:flex-col sm:justify-center sm:gap-2 sm:text-center ${
                                                        data.result.value === 'PASS'
                                                            ? 'border-emerald-600 bg-emerald-50/80 text-emerald-900 shadow-xs'
                                                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                                    }`}
                                                >
                                                    <CheckCircle2
                                                        className={`h-6 w-6 shrink-0 ${data.result.value === 'PASS' ? 'text-emerald-600' : 'text-slate-400'}`}
                                                    />
                                                    <div>
                                                        <div className="text-sm font-semibold">Pass</div>
                                                        <div className="text-[11px] text-slate-500 sm:hidden">
                                                            Normal condition & meet the standards
                                                        </div>
                                                    </div>
                                                </button>
                                            </TooltipWrapper>

                                            {/* FAIL BUTTON */}
                                            <TooltipWrapper caption={`Found damage or difference`}>
                                                <button
                                                    type="button"
                                                    onClick={() => setData('result.value', 'FAIL')}
                                                    className={`flex items-center justify-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all sm:flex-col sm:justify-center sm:gap-2 sm:text-center ${
                                                        data.result.value === 'FAIL'
                                                            ? 'border-rose-600 bg-rose-50/80 text-rose-900 shadow-xs'
                                                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                                    }`}
                                                >
                                                    <XCircle
                                                        className={`h-6 w-6 shrink-0 ${data.result.value === 'FAIL' ? 'text-rose-600' : 'text-slate-400'}`}
                                                    />
                                                    <div>
                                                        <div className="text-sm font-semibold">Fail</div>
                                                        <div className="text-[11px] text-slate-500 sm:hidden">Found damage or difference</div>
                                                    </div>
                                                </button>
                                            </TooltipWrapper>

                                            {/* NOT AVAILABLE (N/A) BUTTON */}
                                            <TooltipWrapper caption={`Not available`}>
                                                <button
                                                    type="button"
                                                    onClick={() => setData('result.value', 'NA')}
                                                    className={`flex items-center justify-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all sm:flex-col sm:justify-center sm:gap-2 sm:text-center ${
                                                        data.result.value === 'NA'
                                                            ? 'border-amber-500 bg-amber-50/80 text-amber-900 shadow-xs'
                                                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                                    }`}
                                                >
                                                    <AlertTriangle
                                                        className={`h-6 w-6 shrink-0 ${data.result.value === 'NA' ? 'text-amber-600' : 'text-slate-400'}`}
                                                    />
                                                    <div>
                                                        <div className="text-sm font-semibold">N/A</div>
                                                        <div className="text-[11px] text-slate-500 sm:hidden">Not available</div>
                                                    </div>
                                                </button>
                                            </TooltipWrapper>
                                        </div>
                                    </div>

                                    <div className={cn(processing || isRetriving ? 'hidden' : 'animate-in fade-in space-y-4 pt-1 duration-200')}>
                                        {/* PICTURE */}
                                        <div
                                            className={cn(
                                                ![InspectionItemType.PHOTO, InspectionItemType.SELECT_PHOTO].includes(
                                                    !currentItemCheck ? InspectionItemType.SELECT : currentItemCheck.item_type,
                                                )
                                                    ? 'hidden'
                                                    : 'space-y-2',
                                            )}
                                        >
                                            {data.result.picture && picturePreview ? (
                                                <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                                                    <img src={picturePreview} alt="Picture" className="h-40 w-full object-fill" />
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="secondary"
                                                        className="absolute right-2 bottom-2 shadow-sm"
                                                        onClick={() => {
                                                            setData('result.picture', undefined);
                                                            setPicturePreview(undefined);
                                                            setData('remove_picture', true);
                                                        }}
                                                    >
                                                        <ImageOff /> Remove Picture
                                                    </Button>
                                                </div>
                                            ) : (
                                                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-sm text-slate-600 transition-colors hover:bg-slate-100">
                                                    <Camera className="h-4 w-4 text-slate-500" />
                                                    <span>Take or upload picture</span>
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        capture="environment"
                                                        className="hidden"
                                                        onChange={handleGetPicture}
                                                    />
                                                </label>
                                            )}
                                            {errors.result_picture && <InputError message={errors.result_picture} />}
                                        </div>

                                        {/* REMARK */}
                                        <div className={cn(processing || isRetriving ? 'hidden' : 'space-y-1.5')}>
                                            <Label htmlFor="notes" className="text-sm font-medium">
                                                Remark
                                            </Label>
                                            <Textarea
                                                id="notes"
                                                placeholder="Something to remember..."
                                                value={data.remark}
                                                onChange={(e) => setData('remark', e.target.value)}
                                                rows={3}
                                                className="resize-none bg-slate-50/50"
                                                error={errors.remark}
                                            />
                                        </div>

                                        {progress && (
                                            <div className="space-y-1.5">
                                                <div className="flex justify-between text-xs font-medium text-slate-600">
                                                    <span>Saving Changes...</span>
                                                    <span>{progress.percentage ? progress.percentage : 0}%</span>
                                                </div>
                                                <Progress value={progress.percentage} className="h-2" max={100} />
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </Deferred>
                </div>

                <div className={cn(!isAdditionalFlagMode ? 'hidden' : 'mx-auto flex min-h-full w-full max-w-xl flex-1 flex-col justify-center py-3')}>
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
                        {inspectionVehicleForm && (
                            <Card className="border-slate-200 shadow-sm">
                                <CardHeader>
                                    <CardTitle className="pt-1 text-xl leading-snug">Additional Flags</CardTitle>
                                    <CardDescription className="text-sm leading-relaxed text-slate-600">
                                        Please fill required flags for more information
                                    </CardDescription>
                                </CardHeader>
                                <Separator />
                                <CardContent className="space-y-5">
                                    {processing && <Spinner message="Saving your progress..." />}
                                    {isRetriving && <Spinner message="Retriving your progress..." />}

                                    {isAdditionalFlagMode && !showAdditionalFlagForm && !processing && !isRetriving && (
                                        <Empty className="border border-dashed">
                                            <EmptyHeader>
                                                <EmptyMedia variant="icon">
                                                    <CheckCircle className="bg-transparent text-green-500" />
                                                </EmptyMedia>
                                                <EmptyTitle>No Additional Flags found</EmptyTitle>
                                                <EmptyDescription>
                                                    You can continue by click finish and by clicking it this vehicle inspection will be posted.
                                                </EmptyDescription>
                                            </EmptyHeader>
                                        </Empty>
                                    )}
                                    <FieldSet
                                        className={cn(
                                            !isAdditionalFlagMode && !showAdditionalFlagForm && !processing && !isRetriving
                                                ? 'hidden'
                                                : 'animate-in fade-in space-y-4 pt-1 duration-200',
                                        )}
                                    >
                                        <FieldGroup className="grid gap-4">
                                            {inspectionVehicleForm.inspection_vehicle_form_use_eta_dest && (
                                                <Field>
                                                    <FieldLabel>
                                                        Estimation Time Arrival (ETA) Destination <Label className="text-red-500">*</Label>
                                                    </FieldLabel>
                                                    <ButtonGroup>
                                                        <Input
                                                            type="text"
                                                            placeholder="dd/MM/yyyy HH:mm:ss"
                                                            maxLength={19}
                                                            readOnly
                                                            value={
                                                                !additionalFlag.data.eta_to_dest
                                                                    ? undefined
                                                                    : dateJSToFormat(
                                                                          additionalFlag.data.eta_to_dest,
                                                                          `${props.config.date_format} HH:mm:ss`,
                                                                      )
                                                            }
                                                            error={additionalFlag.errors.eta_to_dest}
                                                            onBlur={(e) => {
                                                                const dateInput = DateTime.fromFormat(
                                                                    e.target.value,
                                                                    `${props.config.date_format} HH:mm:ss`,
                                                                );
                                                                if (!dateInput.isValid) return;
                                                                additionalFlag.setData('eta_to_dest', dateInput.toJSDate());
                                                            }}
                                                        />
                                                        <Button
                                                            type="button"
                                                            size={'icon'}
                                                            variant={'outline'}
                                                            onClick={() => ETADestionationCalendar.current?.open()}
                                                        >
                                                            <Calendar1 className="text-muted-foreground" />
                                                        </Button>
                                                    </ButtonGroup>
                                                    <FieldDescription>Estimation time to destination harbour, airport, etc.</FieldDescription>
                                                </Field>
                                            )}

                                            {inspectionVehicleForm.inspection_vehicle_form_use_duration && (
                                                <FieldGroup className="grid grid-cols-2">
                                                    <Field>
                                                        <FieldLabel>Duration Start</FieldLabel>
                                                        <ButtonGroup>
                                                            <Input
                                                                type="text"
                                                                placeholder="dd/MM/yyyy HH:mm:ss"
                                                                maxLength={19}
                                                                readOnly
                                                                value={
                                                                    !additionalFlag.data.duration_start
                                                                        ? undefined
                                                                        : dateJSToFormat(
                                                                              additionalFlag.data.duration_start,
                                                                              `${props.config.date_format} HH:mm:ss`,
                                                                          )
                                                                }
                                                                error={additionalFlag.errors.duration_start}
                                                                onBlur={(e) => {
                                                                    const dateInput = DateTime.fromFormat(
                                                                        e.target.value,
                                                                        `${props.config.date_format} HH:mm:ss`,
                                                                    );
                                                                    if (!dateInput.isValid) return;
                                                                    additionalFlag.setData('duration_start', dateInput.toJSDate());
                                                                }}
                                                            />
                                                            <Button
                                                                type="button"
                                                                size={'icon'}
                                                                variant={'outline'}
                                                                onClick={() => DurationStartCalendar.current?.open()}
                                                            >
                                                                <Calendar1 className="text-muted-foreground" />
                                                            </Button>
                                                        </ButtonGroup>
                                                    </Field>
                                                    <Field>
                                                        <FieldLabel>Duration End</FieldLabel>
                                                        <ButtonGroup>
                                                            <Input
                                                                type="text"
                                                                placeholder="dd/MM/yyyy HH:mm:ss"
                                                                maxLength={19}
                                                                readOnly
                                                                value={
                                                                    !additionalFlag.data.duration_end
                                                                        ? undefined
                                                                        : dateJSToFormat(
                                                                              additionalFlag.data.duration_end,
                                                                              `${props.config.date_format} HH:mm:ss`,
                                                                          )
                                                                }
                                                                error={additionalFlag.errors.duration_end}
                                                                onBlur={(e) => {
                                                                    const dateInput = DateTime.fromFormat(
                                                                        e.target.value,
                                                                        `${props.config.date_format} HH:mm:ss`,
                                                                    );
                                                                    if (!dateInput.isValid) return;
                                                                    additionalFlag.setData('duration_end', dateInput.toJSDate());
                                                                }}
                                                            />
                                                            <Button
                                                                type="button"
                                                                size={'icon'}
                                                                variant={'outline'}
                                                                onClick={() => DurarationEndCalendar.current?.open()}
                                                            >
                                                                <Calendar1 className="text-muted-foreground" />
                                                            </Button>
                                                        </ButtonGroup>
                                                    </Field>
                                                </FieldGroup>
                                            )}
                                        </FieldGroup>
                                    </FieldSet>
                                </CardContent>
                            </Card>
                        )}
                    </Deferred>
                </div>

                {/* Navigation */}
                {inspectionVehicleForm && (
                    <div className="sticky bottom-5 z-10 border-t border-slate-200 bg-white py-4">
                        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handlePrev}
                                disabled={(currentSectionIndex === 1 && currentItemCheckIndex === 1) || processing || isRetriving}
                            >
                                <ChevronLeft className="mr-1 h-4 w-4" />
                                Previous
                            </Button>

                            <Button
                                type="button"
                                onClick={handleNext}
                                disabled={
                                    currentSectionIndex > inspectionVehicleForm.inspection_vehicle_form_sections.length || processing || isRetriving
                                }
                                className="bg-slate-900 hover:bg-slate-800"
                            >
                                {isAdditionalFlagMode ? 'Finish' : 'Next'}
                                <ChevronRight className="ml-1 h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )}
            </form>

            {/* calendar arrival time */}
            <CalendarDialog
                ref={ETADestionationCalendar}
                title="Arrival Time (Date)"
                value={additionalFlag.data.eta_to_dest}
                className="w-xs"
                startMonth={DateTime.now().minus({ month: 1 }).toJSDate()}
                endMonth={DateTime.now().plus({ month: 1 }).toJSDate()}
                onSelected={(value) => additionalFlag.setData('eta_to_dest', value)}
                useTime
            />

            {/* calendar duration start */}
            <CalendarDialog
                ref={DurationStartCalendar}
                title="Duration Start (Datetime)"
                value={additionalFlag.data.duration_start}
                className="w-xs"
                startMonth={DateTime.now().minus({ month: 1 }).toJSDate()}
                endMonth={DateTime.now().plus({ month: 1 }).toJSDate()}
                onSelected={(value) => additionalFlag.setData('duration_start', value)}
                useTime
            />

            {/* calendar duration end */}
            <CalendarDialog
                ref={DurarationEndCalendar}
                title="Duration End (Datetime)"
                value={additionalFlag.data.duration_end}
                className="w-xs"
                startMonth={DateTime.now().minus({ month: 1 }).toJSDate()}
                endMonth={DateTime.now().plus({ month: 1 }).toJSDate()}
                onSelected={(value) => additionalFlag.setData('duration_end', value)}
                useTime
            />
        </>
    );
};

Check.breadcrumbs = breadcrumbsData;
export default Check;

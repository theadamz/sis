import {
    AlertTriangle,
    Camera,
    Car,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ClipboardCheck,
    FileText,
    RotateCcw,
    Send,
    ShieldCheck,
    XCircle,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';

// ==========================================
// 1. TIPE DATA (TYPESCRIPT INTERFACES)
// ==========================================

export type InspectionStatus = 'PASS' | 'FAIL' | 'NA' | null;

export interface ChecklistItem {
    id: string;
    title: string;
    description: string;
    isPhotoRequiredOnFail?: boolean;
}

export interface InspectionCategory {
    id: string;
    name: string;
    items: ChecklistItem[];
}

export interface InspectionAnswer {
    itemId: string;
    status: InspectionStatus;
    notes: string;
    photoUrl?: string;
}

interface FlattenedStep {
    stepIndex: number;
    categoryId: string;
    categoryName: string;
    categoryItemIndex: number;
    categoryTotalItems: number;
    item: ChecklistItem;
}

// ==========================================
// 2. MOCK DATA KATEGORI & CHECKLIST
// ==========================================

const MOCK_INSPECTION_DATA: InspectionCategory[] = [
    {
        id: 'cat-eksterior',
        name: 'Eksterior & Bodi Kendaraan',
        items: [
            {
                id: 'chk-1',
                title: 'Kondisi Fisik Bodi & Kaca',
                description: 'Periksa adanya penyok baru, goresan dalam, atau keretakan pada kaca depan, samping, dan spion.',
                isPhotoRequiredOnFail: true,
            },
            {
                id: 'chk-2',
                title: 'Tekanan & Kondisi Ban',
                description: 'Pastikan seluruh ban (termasuk ban serep) tidak kempes, sobek, atau aus melewati batas aman.',
                isPhotoRequiredOnFail: true,
            },
            {
                id: 'chk-3',
                title: 'Segel Pintu Kargo / Box',
                description: 'Pastikan nomor segel sesuai dengan surat jalan dan segel dalam keadaan utuh tidak rusak.',
                isPhotoRequiredOnFail: true,
            },
        ],
    },
    {
        id: 'cat-lampu',
        name: 'Sistem Penerangan & Isyarat',
        items: [
            {
                id: 'chk-4',
                title: 'Lampu Utama & Lampu Rem',
                description: 'Nyalakan lampu dekat, lampu jauh, dan injak pedal rem untuk memastikan semua menyala normal.',
            },
            {
                id: 'chk-5',
                title: 'Lampu Sein, Hazard & Klakson',
                description: 'Uji lampu sein kiri-kanan, lampu hazard, serta fungsi suara klakson.',
            },
        ],
    },
    {
        id: 'cat-kabin',
        name: 'Interior, Dokumen & Perlengkapan',
        items: [
            {
                id: 'chk-6',
                title: 'Kelengkapan Dokumen (STNK & KIR)',
                description: 'Periksa fisik STNK, buku KIR, dan SIM pengemudi masih berlaku dan sesuai dengan unit kendaraan.',
                isPhotoRequiredOnFail: true,
            },
            {
                id: 'chk-7',
                title: 'APAR & Kotak P3K',
                description: 'Pastikan tabung APAR tersedia di dalam kabin, segel aman, dan jarum tekanan berada di area hijau.',
            },
        ],
    },
];

// ==========================================
// 3. KOMPONEN UTAMA WIZARD
// ==========================================

export default function VehicleInspectionWizard() {
    // Informasi kendaraan (bisa berasal dari props / route params)
    const vehicleInfo = {
        plateNumber: 'B 9482 KXT',
        vehicleType: 'Truk Box Engkel',
        driverName: 'Budi Santoso',
        checkpoint: 'Gerbang Utama - Pos 1 (Check-In)',
    };

    // Flatten kategori & item menjadi urutan langkah wizard
    const steps: FlattenedStep[] = useMemo(() => {
        const list: FlattenedStep[] = [];
        let globalIndex = 0;

        MOCK_INSPECTION_DATA.forEach((category) => {
            category.items.forEach((item, idx) => {
                list.push({
                    stepIndex: globalIndex++,
                    categoryId: category.id,
                    categoryName: category.name,
                    categoryItemIndex: idx + 1,
                    categoryTotalItems: category.items.length,
                    item,
                });
            });
        });

        return list;
    }, []);

    const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
    const [isReviewMode, setIsReviewMode] = useState<boolean>(false);
    const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

    // State menyimpan jawaban tiap checklist
    const [answers, setAnswers] = useState<Record<string, InspectionAnswer>>({});

    const totalSteps = steps.length;
    const activeStep = steps[currentStepIndex];

    const currentAnswer: InspectionAnswer = answers[activeStep?.item.id] || {
        itemId: activeStep?.item.id,
        status: null,
        notes: '',
        photoUrl: undefined,
    };

    // Hitung progress persentase
    const answeredCount = Object.values(answers).filter((a) => a.status !== null).length;
    const progressPercentage = isReviewMode ? 100 : Math.round(((currentStepIndex + 1) / totalSteps) * 100);

    // Handler update status
    const handleSelectStatus = (status: InspectionStatus) => {
        setAnswers((prev) => ({
            ...prev,
            [activeStep.item.id]: {
                ...currentAnswer,
                itemId: activeStep.item.id,
                status,
            },
        }));
    };

    // Handler update catatan
    const handleNotesChange = (notes: string) => {
        setAnswers((prev) => ({
            ...prev,
            [activeStep.item.id]: {
                ...currentAnswer,
                itemId: activeStep.item.id,
                notes,
            },
        }));
    };

    // Simulasi unggah bukti foto (terintegrasi kamera HP / Capacitor)
    const handleSimulatePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const previewUrl = URL.createObjectURL(file);
        setAnswers((prev) => ({
            ...prev,
            [activeStep.item.id]: {
                ...currentAnswer,
                itemId: activeStep.item.id,
                photoUrl: previewUrl,
            },
        }));
    };

    // Navigasi ke langkah berikutnya
    const handleNext = () => {
        if (currentStepIndex < totalSteps - 1) {
            setCurrentStepIndex((prev) => prev + 1);
        } else {
            setIsReviewMode(true);
        }
    };

    // Navigasi ke langkah sebelumnya
    const handlePrev = () => {
        if (isReviewMode) {
            setIsReviewMode(false);
        } else if (currentStepIndex > 0) {
            setCurrentStepIndex((prev) => prev - 1);
        }
    };

    // Validasi apakah tombol "Selanjutnya" aktif
    const isCurrentStepValid = useMemo(() => {
        if (!currentAnswer.status) return false;
        // Jika status FAIL (Temuan), wajib isi catatan agar laporan akurat
        if (currentAnswer.status === 'FAIL' && currentAnswer.notes.trim() === '') {
            return false;
        }
        return true;
    }, [currentAnswer]);

    // Submit final
    const handleFinalSubmit = () => {
        const payload = {
            vehicle: vehicleInfo,
            inspectedAt: new Date().toISOString(),
            results: Object.values(answers),
        };
        console.log('Payload Pemeriksaan Kendaraan:', payload);
        setIsSubmitted(true);
    };

    // Reset form untuk pemeriksaan baru
    const handleReset = () => {
        setAnswers({});
        setCurrentStepIndex(0);
        setIsReviewMode(false);
        setIsSubmitted(false);
    };

    // ==========================================
    // 4. TAMPILAN SUKSES SUBMIT
    // ==========================================
    if (isSubmitted) {
        const failCount = Object.values(answers).filter((a) => a.status === 'FAIL').length;

        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
                <Card className="w-full max-w-md border-slate-200 shadow-sm">
                    <CardHeader className="space-y-2 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                            <ShieldCheck className="h-8 w-8" />
                        </div>
                        <CardTitle className="text-xl">Pemeriksaan Selesai</CardTitle>
                        <CardDescription>
                            Data inspeksi kendaraan <span className="font-semibold text-slate-900">{vehicleInfo.plateNumber}</span> telah tersimpan ke
                            dalam sistem.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="space-y-2 rounded-lg bg-slate-100 p-3.5 text-sm">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Status Keseluruhan</span>
                                {failCount > 0 ? (
                                    <Badge variant="destructive">{failCount} Temuan Ketidaksesuaian</Badge>
                                ) : (
                                    <Badge className="bg-emerald-600 hover:bg-emerald-700">Layak / Aman</Badge>
                                )}
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Total Item Diperiksa</span>
                                <span className="font-medium">
                                    {answeredCount} / {totalSteps} Item
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Pos Pemeriksaan</span>
                                <span className="font-medium">{vehicleInfo.checkpoint}</span>
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button onClick={handleReset} className="w-full" variant="outline">
                            <RotateCcw className="mr-2 h-4 w-4" />
                            Mulai Pemeriksaan Kendaraan Baru
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        );
    }

    // ==========================================
    // 5. TAMPILAN UTAMA WIZARD & REVIEW
    // ==========================================
    return (
        <div className="flex min-h-screen flex-col justify-between bg-slate-50">
            {/* TOP BAR / IDENTITAS KENDARAAN */}
            <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
                <div className="mx-auto max-w-xl space-y-3 px-4 py-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="rounded-lg bg-slate-900 p-2 text-white">
                                <Car className="h-5 w-5" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h1 className="text-base font-bold tracking-tight text-slate-900">{vehicleInfo.plateNumber}</h1>
                                    <Badge variant="secondary" className="text-xs font-normal">
                                        {vehicleInfo.vehicleType}
                                    </Badge>
                                </div>
                                <p className="text-xs text-slate-500">
                                    Pengemudi: {vehicleInfo.driverName} • {vehicleInfo.checkpoint}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* PROGRESS BAR */}
                    <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-medium text-slate-600">
                            <span>{isReviewMode ? 'Ringkasan Akhir' : `Pengecekan ${currentStepIndex + 1} dari ${totalSteps}`}</span>
                            <span>{progressPercentage}%</span>
                        </div>
                        <Progress value={progressPercentage} className="h-2" />
                    </div>
                </div>
            </header>

            {/* KONTEN UTAMA */}
            <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center p-4">
                {!isReviewMode ? (
                    /* MODE CHECKLIST SATU PER SATU */
                    <Card className="border-slate-200 shadow-sm">
                        <CardHeader className="space-y-2 pb-3">
                            <div className="flex items-center justify-between gap-2">
                                <Badge variant="outline" className="border-blue-200 bg-blue-50 font-medium text-blue-700">
                                    Kategori: {activeStep.categoryName}
                                </Badge>
                                <span className="text-xs font-medium text-slate-400">
                                    Item {activeStep.categoryItemIndex}/{activeStep.categoryTotalItems}
                                </span>
                            </div>
                            <CardTitle className="pt-1 text-xl leading-snug">{activeStep.item.title}</CardTitle>
                            <CardDescription className="text-sm leading-relaxed text-slate-600">{activeStep.item.description}</CardDescription>
                        </CardHeader>

                        <Separator />

                        <CardContent className="space-y-5 pt-5">
                            {/* PILIHAN STATUS PEMERIKSAAN */}
                            <div className="space-y-2.5">
                                <Label className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Hasil Pemeriksaan</Label>
                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                                    {/* TOMBOL SESUAI / OK */}
                                    <button
                                        type="button"
                                        onClick={() => handleSelectStatus('PASS')}
                                        className={`flex items-center justify-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all sm:flex-col sm:justify-center sm:gap-2 sm:text-center ${
                                            currentAnswer.status === 'PASS'
                                                ? 'border-emerald-600 bg-emerald-50/80 text-emerald-900 shadow-xs'
                                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                        }`}
                                    >
                                        <CheckCircle2
                                            className={`h-6 w-6 shrink-0 ${currentAnswer.status === 'PASS' ? 'text-emerald-600' : 'text-slate-400'}`}
                                        />
                                        <div>
                                            <div className="text-sm font-semibold">Sesuai / Baik</div>
                                            <div className="text-[11px] text-slate-500 sm:hidden">Kondisi normal & memenuhi standar</div>
                                        </div>
                                    </button>

                                    {/* TOMBOL TEMUAN / TIDAK SESUAI */}
                                    <button
                                        type="button"
                                        onClick={() => handleSelectStatus('FAIL')}
                                        className={`flex items-center justify-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all sm:flex-col sm:justify-center sm:gap-2 sm:text-center ${
                                            currentAnswer.status === 'FAIL'
                                                ? 'border-rose-600 bg-rose-50/80 text-rose-900 shadow-xs'
                                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                        }`}
                                    >
                                        <XCircle
                                            className={`h-6 w-6 shrink-0 ${currentAnswer.status === 'FAIL' ? 'text-rose-600' : 'text-slate-400'}`}
                                        />
                                        <div>
                                            <div className="text-sm font-semibold">Tidak Sesuai</div>
                                            <div className="text-[11px] text-slate-500 sm:hidden">Ditemukan kerusakan atau selisih</div>
                                        </div>
                                    </button>

                                    {/* TOMBOL TIDAK BERLAKU (N/A) */}
                                    <button
                                        type="button"
                                        onClick={() => handleSelectStatus('NA')}
                                        className={`flex items-center justify-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all sm:flex-col sm:justify-center sm:gap-2 sm:text-center ${
                                            currentAnswer.status === 'NA'
                                                ? 'border-amber-500 bg-amber-50/80 text-amber-900 shadow-xs'
                                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                        }`}
                                    >
                                        <AlertTriangle
                                            className={`h-6 w-6 shrink-0 ${currentAnswer.status === 'NA' ? 'text-amber-600' : 'text-slate-400'}`}
                                        />
                                        <div>
                                            <div className="text-sm font-semibold">Tidak Ada</div>
                                            <div className="text-[11px] text-slate-500 sm:hidden">Tidak relevan pada unit ini</div>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            {/* INPUT CATATAN & BUKTI FOTO (MUNCUL KONDISIONAL / OPSIONAL) */}
                            {currentAnswer.status !== null && (
                                <div className="animate-in fade-in space-y-4 pt-1 duration-200">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="notes" className="text-sm font-medium">
                                            Catatan Lapangan{' '}
                                            {currentAnswer.status === 'FAIL' ? (
                                                <span className="text-rose-600">* (Wajib diisi)</span>
                                            ) : (
                                                <span className="font-normal text-slate-400">(Opsional)</span>
                                            )}
                                        </Label>
                                        <Textarea
                                            id="notes"
                                            placeholder={
                                                currentAnswer.status === 'FAIL'
                                                    ? 'Jelaskan detail temuan kerusakan atau ketidaksesuaian...'
                                                    : 'Tambahkan keterangan tambahan bila perlu...'
                                            }
                                            value={currentAnswer.notes}
                                            onChange={(e) => handleNotesChange(e.target.value)}
                                            rows={3}
                                            className="resize-none bg-slate-50/50"
                                        />
                                    </div>

                                    {/* UNGGAH FOTO BUKTI */}
                                    <div className="space-y-2">
                                        <Label className="flex items-center justify-between text-sm font-medium">
                                            <span>Dokumentasi Foto</span>
                                            {currentAnswer.status === 'FAIL' && activeStep.item.isPhotoRequiredOnFail && (
                                                <span className="text-xs font-normal text-amber-600">Disarankan melampirkan foto temuan</span>
                                            )}
                                        </Label>

                                        {currentAnswer.photoUrl ? (
                                            <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                                                <img src={currentAnswer.photoUrl} alt="Bukti pemeriksaan" className="h-40 w-full object-cover" />
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="secondary"
                                                    className="absolute right-2 bottom-2 shadow-sm"
                                                    onClick={() =>
                                                        setAnswers((prev) => ({
                                                            ...prev,
                                                            [activeStep.item.id]: {
                                                                ...currentAnswer,
                                                                photoUrl: undefined,
                                                            },
                                                        }))
                                                    }
                                                >
                                                    Ganti Foto
                                                </Button>
                                            </div>
                                        ) : (
                                            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-sm text-slate-600 transition-colors hover:bg-slate-100">
                                                <Camera className="h-4 w-4 text-slate-500" />
                                                <span>Ambil / Unggah Foto Bukti</span>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    capture="environment"
                                                    className="hidden"
                                                    onChange={handleSimulatePhotoUpload}
                                                />
                                            </label>
                                        )}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ) : (
                    /* MODE REVIEW RINGKASAN SEBELUM SUBMIT */
                    <Card className="border-slate-200 shadow-sm">
                        <CardHeader>
                            <div className="flex items-center gap-2 text-slate-900">
                                <ClipboardCheck className="h-5 w-5 text-blue-600" />
                                <CardTitle className="text-lg">Ringkasan Hasil Pemeriksaan</CardTitle>
                            </div>
                            <CardDescription>
                                Pastikan seluruh item telah sesuai sebelum mengirim laporan. Klik item jika ingin mengubah jawaban.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="max-h-[60vh] space-y-5 overflow-y-auto">
                            {MOCK_INSPECTION_DATA.map((category) => (
                                <div key={category.id} className="space-y-2">
                                    <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">{category.name}</h3>
                                    <div className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white">
                                        {category.items.map((item) => {
                                            const ans = answers[item.id];
                                            const targetStepIndex = steps.findIndex((s) => s.item.id === item.id);

                                            return (
                                                <button
                                                    key={item.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setCurrentStepIndex(targetStepIndex);
                                                        setIsReviewMode(false);
                                                    }}
                                                    className="flex w-full items-start justify-between gap-3 p-3 text-left transition-colors hover:bg-slate-50"
                                                >
                                                    <div className="space-y-1">
                                                        <p className="text-sm font-medium text-slate-900">{item.title}</p>
                                                        {ans?.notes && (
                                                            <p className="flex items-center gap-1 text-xs text-slate-500">
                                                                <FileText className="h-3 w-3 shrink-0" />
                                                                {ans.notes}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <div className="shrink-0">
                                                        {ans?.status === 'PASS' && (
                                                            <Badge className="border-0 bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                                                                Sesuai
                                                            </Badge>
                                                        )}
                                                        {ans?.status === 'FAIL' && <Badge variant="destructive">Temuan</Badge>}
                                                        {ans?.status === 'NA' && <Badge variant="secondary">N/A</Badge>}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}
            </main>

            {/* BOTTOM NAVIGATION BAR */}
            <footer className="sticky bottom-0 z-10 border-t border-slate-200 bg-white">
                <div className="mx-auto flex max-w-xl items-center gap-3 p-4">
                    <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        onClick={handlePrev}
                        disabled={currentStepIndex === 0 && !isReviewMode}
                        className="w-1/3"
                    >
                        <ChevronLeft className="mr-1 h-4 w-4" />
                        Sebelumnya
                    </Button>

                    {!isReviewMode ? (
                        <Button
                            type="button"
                            size="lg"
                            onClick={handleNext}
                            disabled={!isCurrentStepValid}
                            className="w-2/3 bg-slate-900 hover:bg-slate-800"
                        >
                            {currentStepIndex === totalSteps - 1 ? 'Tinjau Hasil' : 'Check Selanjutnya'}
                            <ChevronRight className="ml-1 h-4 w-4" />
                        </Button>
                    ) : (
                        <Button type="button" size="lg" onClick={handleFinalSubmit} className="w-2/3 bg-emerald-600 text-white hover:bg-emerald-700">
                            <Send className="mr-2 h-4 w-4" />
                            Kirim Laporan Pemeriksaan
                        </Button>
                    )}
                </div>
            </footer>
        </div>
    );
}

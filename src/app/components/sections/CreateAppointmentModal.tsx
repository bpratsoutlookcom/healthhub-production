import React, { useState, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "../ui/select";
import { Textarea } from "../ui/textarea";
import { supabase } from "../../../lib/supabase";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface Patient {
    id: string;
    name: string;
}

interface Location {
    id: string;
    name: string;
}

interface CreateAppointmentModalProps {
    isOpen: boolean;
    onClose: () => void;
    professionalId: string;
    onSuccess: () => void;
}

export function CreateAppointmentModal({
    isOpen,
    onClose,
    professionalId,
    onSuccess,
}: CreateAppointmentModalProps) {
    const [loading, setLoading] = useState(false);
    const [patients, setPatients] = useState<Patient[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [formData, setFormData] = useState({
        patientId: "",
        locationId: "",
        date: "",
        startTime: "",
        endTime: "",
        modality: "presencial",
        notes: "",
    });

    useEffect(() => {
        if (isOpen) {
            fetchPatients();
            fetchLocations();
        }
    }, [isOpen]);

    const fetchPatients = async () => {
        const { data, error } = await supabase
            .from("patients")
            .select("id, name")
            .order("name");
        if (error) {
            console.error("Error fetching patients:", error);
        } else {
            setPatients(data || []);
        }
    };

    const fetchLocations = async () => {
        const { data, error } = await supabase
            .from("locations")
            .select("id, name")
            .order("name");
        if (error) {
            console.error("Error fetching locations:", error);
        } else {
            setLocations(data || []);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.patientId || !formData.locationId || !formData.date || !formData.startTime || !formData.endTime) {
            toast.error("Por favor completa todos los campos obligatorios");
            return;
        }

        if (formData.endTime <= formData.startTime) {
            toast.error("La hora de fin debe ser posterior a la hora de inicio");
            return;
        }

        setLoading(true);

        try {
            // 1. Check for overlaps
            const { data: overlaps, error: overlapError } = await supabase
                .from("appointments")
                .select("id")
                .eq("professional_id", professionalId)
                .eq("date", formData.date)
                .eq("status", "confirmado")
                .or(`and(start_time.lte.${formData.startTime},end_time.gt.${formData.startTime}),and(start_time.lt.${formData.endTime},end_time.gte.${formData.endTime})`);

            if (overlapError) throw overlapError;
            if (overlaps && overlaps.length > 0) {
                toast.error("Ya existe un turno en ese horario");
                setLoading(false);
                return;
            }

            // 2. Insert appointment
            const selectedPatient = patients.find(p => p.id === formData.patientId);

            const { error: insertError } = await supabase.from("appointments").insert([
                {
                    professional_id: professionalId,
                    patient_id: formData.patientId,
                    location_id: formData.locationId,
                    patient_name: selectedPatient?.name || "Paciente manual",
                    patient_email: "manual@entry.com", // Placeholder or fetch from patient record
                    patient_phone: "000000000",        // Placeholder or fetch from patient record
                    date: formData.date,
                    start_time: formData.startTime,
                    end_time: formData.endTime,
                    modality: formData.modality,
                    status: "confirmado",
                    notes: formData.notes,
                    origin: "manual",
                },
            ]);

            if (insertError) throw insertError;

            toast.success("Turno creado con éxito");
            onSuccess();
            onClose();
        } catch (error: any) {
            console.error("Error creating appointment:", error);
            toast.error("Error al crear el turno: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Crear Nuevo Turno</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="patient">Paciente</Label>
                        <Select
                            value={formData.patientId}
                            onValueChange={(value) => setFormData({ ...formData, patientId: value })}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Seleccionar paciente" />
                            </SelectTrigger>
                            <SelectContent>
                                {patients.map((p) => (
                                    <SelectItem key={p.id} value={p.id}>
                                        {p.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="location">Sede</Label>
                        <Select
                            value={formData.locationId}
                            onValueChange={(value) => setFormData({ ...formData, locationId: value })}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Seleccionar sede" />
                            </SelectTrigger>
                            <SelectContent>
                                {locations.map((l) => (
                                    <SelectItem key={l.id} value={l.id}>
                                        {l.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="date">Fecha</Label>
                            <Input
                                id="date"
                                type="date"
                                value={formData.date}
                                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="modality">Modalidad</Label>
                            <Select
                                value={formData.modality}
                                onValueChange={(value) => setFormData({ ...formData, modality: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="presencial">Presencial</SelectItem>
                                    <SelectItem value="virtual">Virtual</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="startTime">Inicio</Label>
                            <Input
                                id="startTime"
                                type="time"
                                value={formData.startTime}
                                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="endTime">Fin</Label>
                            <Input
                                id="endTime"
                                type="time"
                                value={formData.endTime}
                                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="notes">Notas (Opcional)</Label>
                        <Textarea
                            id="notes"
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            placeholder="Notas adicionales..."
                            className="resize-none"
                        />
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={loading}
                        >
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={loading} className="bg-teal-600 hover:bg-teal-700 text-white">
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Crear Turno
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

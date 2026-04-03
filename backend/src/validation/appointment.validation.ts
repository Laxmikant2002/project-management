import { z } from 'zod';
import { AppointmentStatusEnum } from '../models/appointment.model';

export const appointmentIdSchema = z.string().trim().min(1);

export const appointmentTitleSchema = z.string().trim().min(1).max(255);

export const appointmentDescriptionSchema = z.string().trim().optional();

export const appointmentLocationSchema = z.string().trim().optional();

export const appointmentStatusSchema = z.enum(
  Object.values(AppointmentStatusEnum) as [string, ...string[]]
);

export const appointmentAssignedToSchema = z.string().trim().min(1).nullable().optional();

export const appointmentStartAtSchema = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !isNaN(Date.parse(value)), {
    message: 'startAt must be a valid ISO date string',
  });

export const appointmentEndAtSchema = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !isNaN(Date.parse(value)), {
    message: 'endAt must be a valid ISO date string',
  });

export const createAppointmentSchema = z
  .object({
    title: appointmentTitleSchema,
    description: appointmentDescriptionSchema,
    location: appointmentLocationSchema,
    assignedTo: appointmentAssignedToSchema,
    startAt: appointmentStartAtSchema,
    endAt: appointmentEndAtSchema,
    status: appointmentStatusSchema.optional(),
  })
  .refine((data) => new Date(data.endAt).getTime() > new Date(data.startAt).getTime(), {
    message: 'endAt must be greater than startAt',
    path: ['endAt'],
  });

export const updateAppointmentSchema = z
  .object({
    title: appointmentTitleSchema.optional(),
    description: appointmentDescriptionSchema,
    location: appointmentLocationSchema,
    assignedTo: appointmentAssignedToSchema,
    startAt: appointmentStartAtSchema.optional(),
    endAt: appointmentEndAtSchema.optional(),
    status: appointmentStatusSchema.optional(),
  })
  .refine(
    (data) => {
      if (data.startAt && data.endAt) {
        return new Date(data.endAt).getTime() > new Date(data.startAt).getTime();
      }
      return true;
    },
    {
      message: 'endAt must be greater than startAt',
      path: ['endAt'],
    }
  );

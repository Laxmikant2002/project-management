import mongoose, { Document, Schema } from 'mongoose';

export const AppointmentStatusEnum = {
  SCHEDULED: 'SCHEDULED',
  COMPLETED: 'COMPLETED',
  CANCELED: 'CANCELED',
} as const;

export type AppointmentStatusEnumType = keyof typeof AppointmentStatusEnum;

export interface AppointmentDocument extends Document {
  title: string;
  description: string | null;
  workspace: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  assignedTo: mongoose.Types.ObjectId | null;
  location: string | null;
  startAt: Date;
  endAt: Date;
  status: AppointmentStatusEnumType;
  createdAt: Date;
  updatedAt: Date;
}

const appointmentSchema = new Schema<AppointmentDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: null,
    },
    workspace: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    location: {
      type: String,
      trim: true,
      default: null,
    },
    startAt: {
      type: Date,
      required: true,
    },
    endAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(AppointmentStatusEnum),
      default: AppointmentStatusEnum.SCHEDULED,
    },
  },
  {
    timestamps: true,
  }
);

appointmentSchema.index({ workspace: 1, startAt: 1 });
appointmentSchema.index({ workspace: 1, assignedTo: 1, startAt: 1 });

const AppointmentModel = mongoose.model<AppointmentDocument>(
  'Appointment',
  appointmentSchema
);

export default AppointmentModel;

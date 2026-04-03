import AppointmentModel, { AppointmentStatusEnum } from '../models/appointment.model';
import MemberModel from '../models/member.model';
import WorkspaceModel from '../models/workspace.model';
import { BadRequestException, NotFoundException } from '../utils/appError';
import mongoose from 'mongoose';

interface AppointmentInput {
  title: string;
  description?: string;
  location?: string;
  assignedTo?: string | null;
  startAt: string;
  endAt: string;
  status?: string;
}

interface AppointmentUpdateInput {
  title?: string;
  description?: string;
  location?: string;
  assignedTo?: string | null;
  startAt?: string;
  endAt?: string;
  status?: string;
}

const ensureNoDuplicateAppointment = async (
  workspaceId: string,
  title: string,
  startAt: Date,
  endAt: Date,
  excludeAppointmentId?: string
) => {
  const duplicate = await AppointmentModel.findOne({
    workspace: workspaceId,
    title,
    startAt,
    endAt,
    ...(excludeAppointmentId && { _id: { $ne: excludeAppointmentId } }),
  });

  if (duplicate) {
    throw new BadRequestException('Duplicate appointment already exists');
  }
};

const ensureWorkspaceExists = async (workspaceId: string) => {
  const workspace = await WorkspaceModel.findById(workspaceId);
  if (!workspace) {
    throw new NotFoundException('Workspace not found');
  }
};

const ensureMemberInWorkspace = async (workspaceId: string, userId: string) => {
  const isMember = await MemberModel.exists({
    workspaceId,
    userId,
  });

  if (!isMember) {
    throw new NotFoundException('Assigned user is not a member of the workspace');
  }
};

export const createAppointmentService = async (
  workspaceId: string,
  userId: string,
  body: AppointmentInput
) => {
  await ensureWorkspaceExists(workspaceId);

  const startAt = new Date(body.startAt);
  const endAt = new Date(body.endAt);

  await ensureNoDuplicateAppointment(workspaceId, body.title, startAt, endAt);

  if (body.assignedTo) {
    await ensureMemberInWorkspace(workspaceId, body.assignedTo);
  }

  const appointment = new AppointmentModel({
    title: body.title,
    description: body.description,
    location: body.location,
    assignedTo: body.assignedTo,
    startAt,
    endAt,
    status: body.status || AppointmentStatusEnum.SCHEDULED,
    workspace: workspaceId,
    createdBy: userId,
  });

  await appointment.save();

  return { appointment };
};

export const getAllAppointmentsService = async (
  workspaceId: string,
  filters: {
    assignedTo?: string[];
    status?: string[];
    startFrom?: string;
    endTo?: string;
    keyword?: string;
  },
  pagination: {
    pageSize: number;
    pageNumber: number;
  }
) => {
  await ensureWorkspaceExists(workspaceId);

  const query: Record<string, any> = { workspace: workspaceId };

  if (filters.assignedTo && filters.assignedTo.length > 0) {
    query.assignedTo = { $in: filters.assignedTo };
  }

  if (filters.status && filters.status.length > 0) {
    query.status = { $in: filters.status };
  }

  if (filters.startFrom || filters.endTo) {
    query.startAt = {};
    if (filters.startFrom) {
      query.startAt.$gte = new Date(filters.startFrom);
    }
    if (filters.endTo) {
      query.startAt.$lte = new Date(filters.endTo);
    }
  }

  if (filters.keyword) {
    query.title = { $regex: filters.keyword, $options: 'i' };
  }

  const skip = (pagination.pageNumber - 1) * pagination.pageSize;

  const [appointments, totalCount] = await Promise.all([
    AppointmentModel.find(query)
      .skip(skip)
      .limit(pagination.pageSize)
      .sort({ startAt: 1 })
      .populate('assignedTo', '_id name profilePicture -password')
      .populate('createdBy', '_id name profilePicture -password'),
    AppointmentModel.countDocuments(query),
  ]);

  return {
    appointments,
    pagination: {
      pageSize: pagination.pageSize,
      pageNumber: pagination.pageNumber,
      totalCount,
      totalPages: Math.ceil(totalCount / pagination.pageSize),
      skip,
    },
  };
};

export const getAppointmentByIdService = async (workspaceId: string, appointmentId: string) => {
  await ensureWorkspaceExists(workspaceId);

  const appointment = await AppointmentModel.findOne({
    _id: appointmentId,
    workspace: workspaceId,
  })
    .populate('assignedTo', '_id name profilePicture -password')
    .populate('createdBy', '_id name profilePicture -password');

  if (!appointment) {
    throw new NotFoundException('Appointment not found');
  }

  return { appointment };
};

export const updateAppointmentService = async (
  workspaceId: string,
  appointmentId: string,
  body: AppointmentUpdateInput
) => {
  await ensureWorkspaceExists(workspaceId);

  const appointment = await AppointmentModel.findOne({
    _id: appointmentId,
    workspace: workspaceId,
  });

  if (!appointment) {
    throw new NotFoundException('Appointment not found');
  }

  if (body.assignedTo) {
    await ensureMemberInWorkspace(workspaceId, body.assignedTo);
  }

  const nextStart = body.startAt ? new Date(body.startAt) : appointment.startAt;
  const nextEnd = body.endAt ? new Date(body.endAt) : appointment.endAt;
  const nextTitle = body.title ?? appointment.title;

  if (nextEnd.getTime() <= nextStart.getTime()) {
    throw new BadRequestException('endAt must be greater than startAt');
  }

  await ensureNoDuplicateAppointment(
    workspaceId,
    nextTitle,
    nextStart,
    nextEnd,
    appointmentId
  );

  if (body.title !== undefined) appointment.title = body.title;
  if (body.description !== undefined) appointment.description = body.description || null;
  if (body.location !== undefined) appointment.location = body.location || null;
  if (body.assignedTo !== undefined) {
    appointment.assignedTo = body.assignedTo
      ? new mongoose.Types.ObjectId(body.assignedTo)
      : null;
  }
  if (body.startAt !== undefined) appointment.startAt = new Date(body.startAt);
  if (body.endAt !== undefined) appointment.endAt = new Date(body.endAt);
  if (body.status !== undefined) appointment.status = body.status as any;

  await appointment.save();

  return { appointment };
};

export const deleteAppointmentByIdService = async (
  workspaceId: string,
  appointmentId: string
) => {
  await ensureWorkspaceExists(workspaceId);

  const appointment = await AppointmentModel.findOneAndDelete({
    _id: appointmentId,
    workspace: workspaceId,
  });

  if (!appointment) {
    throw new NotFoundException('Appointment not found');
  }

  return { appointment };
};

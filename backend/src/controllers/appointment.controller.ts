import { NextFunction, Request, Response } from 'express';
import { HTTPSTATUS } from '../config/http.config';
import { Permissions } from '../enums/role.enum';
import { asyncHandler } from '../middlewares/asyncHandler.middleware';
import { getMemberRoleWorkspace } from '../services/member.service';
import { roleGuard } from '../utils/roleGuard';
import {
  appointmentIdSchema,
  createAppointmentSchema,
  updateAppointmentSchema,
} from '../validation/appointment.validation';
import { workspaceIdSchema } from '../validation/workspace.validation';
import {
  createAppointmentService,
  deleteAppointmentByIdService,
  getAllAppointmentsService,
  getAppointmentByIdService,
  updateAppointmentService,
} from '../services/appointment.service';

export const createAppointmentController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?._id;
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const body = createAppointmentSchema.parse(req.body);

    const { role } = await getMemberRoleWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.CREATE_TASK]);

    const { appointment } = await createAppointmentService(workspaceId, userId, body);

    return res.status(HTTPSTATUS.CREATED).json({
      message: 'Appointment created successfully',
      appointment,
    });
  }
);

export const getAllAppointmentsController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?._id;
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const filters = {
      assignedTo: req.query.assignedTo
        ? (req.query.assignedTo as string).split(',')
        : undefined,
      status: req.query.status ? (req.query.status as string).split(',') : undefined,
      startFrom: req.query.startFrom as string | undefined,
      endTo: req.query.endTo as string | undefined,
      keyword: req.query.keyword as string | undefined,
    };

    const pagination = {
      pageSize: parseInt(req.query.pageSize as string) || 10,
      pageNumber: parseInt(req.query.pageNumber as string) || 1,
    };

    const { appointments, pagination: pageInfo } = await getAllAppointmentsService(
      workspaceId,
      filters,
      pagination
    );

    return res.status(HTTPSTATUS.OK).json({
      message: 'Appointments fetched successfully',
      appointments,
      pagination: pageInfo,
    });
  }
);

export const getAppointmentByIdController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?._id;
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const appointmentId = appointmentIdSchema.parse(req.params.id);

    const { role } = await getMemberRoleWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const { appointment } = await getAppointmentByIdService(workspaceId, appointmentId);

    return res.status(HTTPSTATUS.OK).json({
      message: 'Appointment fetched successfully',
      appointment,
    });
  }
);

export const updateAppointmentController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?._id;
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const appointmentId = appointmentIdSchema.parse(req.params.id);
    const body = updateAppointmentSchema.parse(req.body);

    const { role } = await getMemberRoleWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_TASK]);

    const { appointment } = await updateAppointmentService(workspaceId, appointmentId, body);

    return res.status(HTTPSTATUS.OK).json({
      message: 'Appointment updated successfully',
      appointment,
    });
  }
);

export const deleteAppointmentByIdController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?._id;
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const appointmentId = appointmentIdSchema.parse(req.params.id);

    const { role } = await getMemberRoleWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.DELETE_TASK]);

    const { appointment } = await deleteAppointmentByIdService(workspaceId, appointmentId);

    return res.status(HTTPSTATUS.OK).json({
      message: 'Appointment deleted successfully',
      appointment,
    });
  }
);

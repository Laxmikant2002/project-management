import { Router } from 'express';
import {
  createAppointmentController,
  deleteAppointmentByIdController,
  getAllAppointmentsController,
  getAppointmentByIdController,
  updateAppointmentController,
} from '../controllers/appointment.controller';

const appointmentRoutes = Router();

appointmentRoutes.post('/workspace/:workspaceId/create', createAppointmentController);
appointmentRoutes.get('/workspace/:workspaceId/all', getAllAppointmentsController);
appointmentRoutes.get('/:id/workspace/:workspaceId', getAppointmentByIdController);
appointmentRoutes.put('/:id/workspace/:workspaceId/update', updateAppointmentController);
appointmentRoutes.delete('/:id/workspace/:workspaceId/delete', deleteAppointmentByIdController);

export default appointmentRoutes;

from datetime import date, datetime, time, timedelta

from sqlalchemy import and_, or_, select
from sqlalchemy.sql.elements import ColumnElement

from app.core.clock import server_timezone
from app.modules.clients.models import Client, ClientWorkActivity
from app.modules.internal_operations.models import InternalOperation
from app.modules.service_checklists.models import ServiceDeliveryRecord
from app.modules.tickets.models import (
    Ticket, TicketAssignmentHistory, TicketComment, TicketStatusHistory, TicketWorklog,
)
from app.modules.uat.models import DeploymentPlan, DeploymentStep, UatCycle, UatCycleTest, UatTestAttempt
from app.modules.visits.models import ClientVisitOccurrence
from app.modules.work_assignments.models import WorkAssignment, WorkAssignmentClient


def clients_without_activity(date_from: date, date_to: date) -> ColumnElement[bool]:
    """Match clients with no dated operational activity during the inclusive period."""
    start = datetime.combine(date_from, time.min, tzinfo=server_timezone())
    end = datetime.combine(date_to + timedelta(days=1), time.min, tzinfo=server_timezone())

    def in_period(column):
        return and_(column >= start, column < end)

    def belongs_to_client(statement, client_id, *conditions):
        return statement.where(client_id == Client.id, *conditions).correlate(Client).exists()

    ticket_activity = [
        in_period(Ticket.created_at),
        in_period(Ticket.last_activity_at),
        select(TicketWorklog.id).where(
            TicketWorklog.ticket_id == Ticket.id,
            TicketWorklog.started_at < end, TicketWorklog.ended_at > start,
            TicketWorklog.status != "REJECTED",
        ).correlate(Ticket).exists(),
    ]
    for entity in (TicketComment, TicketStatusHistory, TicketAssignmentHistory):
        ticket_activity.append(select(entity.id).where(
            entity.ticket_id == Ticket.id, in_period(entity.created_at),
        ).correlate(Ticket).exists())

    return ~or_(
        belongs_to_client(select(Ticket.id), Ticket.client_id, or_(*ticket_activity)),
        belongs_to_client(select(ClientWorkActivity.id), ClientWorkActivity.client_id,
                          ClientWorkActivity.work_date.between(date_from, date_to)),
        belongs_to_client(select(ClientVisitOccurrence.id), ClientVisitOccurrence.client_id, or_(
            ClientVisitOccurrence.actual_visit_date.between(date_from, date_to),
            in_period(ClientVisitOccurrence.actual_started_at), in_period(ClientVisitOccurrence.actual_ended_at),
        )),
        belongs_to_client(select(ServiceDeliveryRecord.id), ServiceDeliveryRecord.client_id,
                          in_period(ServiceDeliveryRecord.completed_at)),
        belongs_to_client(select(InternalOperation.id), InternalOperation.client_id,
                          in_period(InternalOperation.completed_at)),
        belongs_to_client(select(WorkAssignment.id).join(
            WorkAssignmentClient, WorkAssignmentClient.assignment_id == WorkAssignment.id,
        ), WorkAssignmentClient.client_id, or_(in_period(WorkAssignment.started_at), in_period(WorkAssignment.completed_at))),
        belongs_to_client(select(DeploymentPlan.id).outerjoin(
            DeploymentStep, DeploymentStep.plan_id == DeploymentPlan.id,
        ), DeploymentPlan.client_id, or_(
            in_period(DeploymentPlan.actual_started_at), in_period(DeploymentPlan.actual_finished_at),
            in_period(DeploymentStep.actual_started_at), in_period(DeploymentStep.actual_finished_at),
        )),
        belongs_to_client(select(UatTestAttempt.id).join(
            UatCycleTest, UatCycleTest.id == UatTestAttempt.cycle_test_id,
        ).join(UatCycle, UatCycle.id == UatCycleTest.cycle_id), UatCycle.client_id, in_period(UatTestAttempt.tested_at)),
    )

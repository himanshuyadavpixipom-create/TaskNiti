'use client';

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useOverlays } from '@/components/shell/Overlays';
import { Avatar } from '@/components/ui/Avatar';
import { useStore } from '@/lib/store';
import { useTaskActions } from '@/lib/use-task-actions';
import { cn, SPACE_COLORS, STATUS_META, STATUS_ORDER } from '@/lib/utils';
import type { Status, Task } from '@/lib/types';
import { DueLabel, NoAssigneeIcon, PriorityLabel, StatusIcon } from './parts';
import { CommentBadge, SubtaskBadge } from './TaskRow';

function CardBody({ task, showSpace }: { task: Task; showSpace?: boolean }) {
  const { getMember, getSpace } = useStore();
  const assignee = getMember(task.assigneeId);
  const space = getSpace(task.spaceId);
  return (
    <>
      <p className={cn('text-[15px] font-semibold leading-snug text-ink', task.status === 'done' && 'text-muted line-through')}>{task.title}</p>
      {showSpace && space && (
        <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-muted">
          <span className={cn('h-2 w-2 rounded-full', SPACE_COLORS[space.color])} />
          {space.name}
        </p>
      )}
      <div className="mt-3 flex items-center gap-3">
        <DueLabel date={task.dueDate} done={task.status === 'done'} />
        <PriorityLabel priority={task.priority} showNone={false} className="[&>svg]:h-3.5 [&>svg]:w-3.5" />
        <span className="ml-auto flex items-center gap-2">
          <CommentBadge task={task} />
          <SubtaskBadge task={task} />
          {assignee ? <Avatar name={assignee.name} /> : <NoAssigneeIcon />}
        </span>
      </div>
    </>
  );
}

function Card({ task, showSpace }: { task: Task; showSpace?: boolean }) {
  const { openTask } = useOverlays();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id, data: { status: task.status } });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      aria-roledescription="Draggable task"
      onClick={() => openTask(task.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') openTask(task.id);
        listeners?.onKeyDown?.(e);
      }}
      className={cn(
        'cursor-grab touch-manipulation select-none rounded-xl border border-line bg-surface p-3.5 text-left shadow-xs transition-shadow hover:shadow-sm active:cursor-grabbing',
        isDragging && 'opacity-40',
      )}
    >
      <CardBody task={task} showSpace={showSpace} />
    </div>
  );
}

function Column({ status, tasks, spaceId, showSpace }: { status: Status; tasks: Task[]; spaceId?: string; showSpace?: boolean }) {
  const { openQuickAdd } = useOverlays();
  const { setNodeRef, isOver } = useDroppable({ id: `col:${status}`, data: { status } });
  return (
    <section
      aria-label={STATUS_META[status].label}
      className="flex w-[82vw] max-w-[330px] shrink-0 snap-center flex-col rounded-2xl bg-canvas-subtle p-2 ring-1 ring-line md:w-72 xl:w-auto xl:min-w-[250px] xl:max-w-none xl:flex-1"
    >
      <header className="flex items-center gap-2 px-2 py-2">
        <StatusIcon status={status} />
        <h2 className="text-sm font-bold text-ink">{STATUS_META[status].label}</h2>
        <span className="rounded-full bg-surface-hover px-2 text-xs font-bold tabular-nums leading-5 text-muted">{tasks.length}</span>
        <button
          type="button"
          aria-label={`Add task to ${STATUS_META[status].label}`}
          onClick={() => openQuickAdd({ spaceId, status })}
          className="ml-auto flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-ink pointer-coarse:h-10 pointer-coarse:w-10"
        >
          <Plus size={16} strokeWidth={1.75} />
        </button>
      </header>
      <div ref={setNodeRef} className={cn('flex min-h-24 flex-1 flex-col gap-2 rounded-xl p-1 transition-colors', isOver && 'bg-mint-100/60 dark:bg-surface-hover')}>
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((t) => (
            <Card key={t.id} task={t} showSpace={showSpace} />
          ))}
        </SortableContext>
        {!tasks.length && <p className="px-2 py-6 text-center text-sm text-muted">Drop tasks here</p>}
      </div>
    </section>
  );
}

export function TaskBoard({ tasks, spaceId, showSpace }: { tasks: Task[]; spaceId?: string; showSpace?: boolean }) {
  const { move } = useTaskActions();
  const [active, setActive] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onStart = (e: DragStartEvent) => setActive(tasks.find((t) => t.id === e.active.id) ?? null);

  const onEnd = (e: DragEndEvent) => {
    setActive(null);
    const { active: a, over } = e;
    if (!over) return;
    const task = tasks.find((t) => t.id === a.id);
    if (!task) return;
    const overId = String(over.id);
    let status: Status;
    let beforeId: string | null = null;
    if (overId.startsWith('col:')) {
      status = overId.slice(4) as Status;
    } else {
      const target = tasks.find((t) => t.id === overId);
      if (!target) return;
      status = target.status;
      const column = tasks.filter((t) => t.status === status);
      const overIdx = column.findIndex((t) => t.id === overId);
      const activeIdx = column.findIndex((t) => t.id === task.id);
      beforeId = activeIdx !== -1 && activeIdx < overIdx ? column[overIdx + 1]?.id ?? null : overId;
      if (beforeId === task.id) return;
    }
    move(task, status, beforeId);
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={onStart} onDragEnd={onEnd} onDragCancel={() => setActive(null)}>
      <div className="-mx-4 flex snap-x snap-mandatory items-start gap-3 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        {STATUS_ORDER.map((s) => (
          <Column key={s} status={s} tasks={tasks.filter((t) => t.status === s)} spaceId={spaceId} showSpace={showSpace} />
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 180 }}>
        {active ? (
          <div className="rotate-1 rounded-xl border border-line-control bg-surface p-3.5 shadow-lg">
            <CardBody task={active} showSpace={showSpace} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

import { Component, computed, input, model, signal } from '@angular/core';
import { GameEntity } from '../daily-game';
import { FallbackPipe } from '../../shared/presentation.pipes';

@Component({
  selector: 'app-game-timeline',
  imports: [FallbackPipe],
  templateUrl: './game-timeline.component.html',
})
export class GameTimelineComponent {
  readonly entities = input.required<GameEntity[]>();
  readonly canReorder = input(false);
  readonly showYears = input(false);
  readonly submitting = input(false);
  readonly order = model<number[]>([]);

  protected readonly draggedEntityId = signal<number | null>(null);
  protected readonly reorderAnnouncement = signal('');
  protected readonly orderedEntities = computed(() => {
    let entities: GameEntity[];
    if (this.showYears()) {
      entities = [...this.entities()].sort(compareEntitiesByYear);
    } else {
      const entitiesById = new Map(this.entities().map((entity) => [entity.id, entity]));
      entities = this.order()
        .map((id) => entitiesById.get(id))
        .filter((entity): entity is GameEntity => entity !== undefined);
    }

    return entities;
  });

  protected moveEntity(entityId: number, offset: number): void {
    if (!this.canReorder()) {
      return;
    }

    this.reorderEntity(entityId, this.order().indexOf(entityId) + offset);
  }

  protected onEntityKeydown(event: KeyboardEvent, entityId: number): void {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
      return;
    }

    event.preventDefault();
    this.moveEntity(entityId, event.key === 'ArrowUp' ? -1 : 1);
  }

  protected onDragStart(event: DragEvent, entityId: number): void {
    if (!this.canReorder()) {
      event.preventDefault();
      return;
    }

    this.draggedEntityId.set(entityId);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(entityId));
    }
  }

  protected onDragOver(event: DragEvent): void {
    if (this.canReorder()) {
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move';
      }
    }
  }

  protected onDrop(event: DragEvent, targetEntityId: number): void {
    event.preventDefault();
    if (!this.canReorder()) {
      this.draggedEntityId.set(null);
      return;
    }

    const sourceEntityId = this.draggedEntityId();
    if (sourceEntityId !== null && sourceEntityId !== targetEntityId) {
      this.reorderEntity(sourceEntityId, this.order().indexOf(targetEntityId));
    }
    this.draggedEntityId.set(null);
  }

  private reorderEntity(entityId: number, targetIndex: number): void {
    const ids = this.order();
    const sourceIndex = ids.indexOf(entityId);
    if (
      sourceIndex < 0 ||
      targetIndex < 0 ||
      targetIndex >= ids.length ||
      sourceIndex === targetIndex
    ) {
      return;
    }

    const reorderedIds = [...ids];
    reorderedIds.splice(sourceIndex, 1);
    reorderedIds.splice(targetIndex, 0, entityId);
    this.order.set(reorderedIds);
    this.reorderAnnouncement.set(
      `${this.entities().find((entity) => entity.id === entityId)?.title} déplacé à la position ${targetIndex + 1} sur ${ids.length}.`,
    );
  }
}

function compareEntitiesByYear(left: GameEntity, right: GameEntity): number {
  if (left.year == null) {
    return right.year == null ? 0 : -1;
  }
  if (right.year == null) {
    return 1;
  }
  return left.year - right.year;
}

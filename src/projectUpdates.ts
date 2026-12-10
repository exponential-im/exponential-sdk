import type { TrpcClient } from './client.js';
import type { ProjectUpdate, ProjectUpdateHealth } from './types/project.js';

export interface ProjectUpdateAddInput {
  /** The project's cuid — not its slug. `projects.get(slug)` resolves one. */
  projectId: string;
  /** Markdown. One or two sentences on where the project stands. */
  content: string;
  health: ProjectUpdateHealth;
}

export interface ProjectUpdatesListOptions {
  /** How many updates to return, newest first. 1–50; the server defaults to 10. */
  limit?: number;
}

/**
 * Project updates: the short posted status ("where it stands") shown at the
 * top of the Status card on a project's Overview tab. Each one carries its
 * author, its time and a health value. They are posted, never generated.
 *
 * Reading needs view access to the project; posting needs edit access; only
 * the author deletes an update.
 */
export class ProjectUpdatesApi {
  constructor(private client: TrpcClient) {}

  /** The project's updates, newest first. */
  async list(
    projectId: string,
    options: ProjectUpdatesListOptions = {},
  ): Promise<ProjectUpdate[]> {
    return await this.client.projectUpdate.list.query({
      projectId,
      limit: options.limit,
    }) as ProjectUpdate[];
  }

  /** Post an update. It becomes the one the Status card shows. */
  async add(input: ProjectUpdateAddInput): Promise<ProjectUpdate> {
    return await this.client.projectUpdate.add.mutate(input) as ProjectUpdate;
  }

  /** Delete one of your own updates. There is no undo. */
  async delete(updateId: string): Promise<{ id: string }> {
    return await this.client.projectUpdate.delete.mutate({
      updateId,
    }) as { id: string };
  }
}

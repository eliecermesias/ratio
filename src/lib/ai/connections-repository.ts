export type PublicAiConnection = {
  id: number;
  status: string;
  authMethod: string;
  remoteAccountLabel: string | null;
  expiresAt: Date | null;
  providerDefinition: {
    kind: string;
    displayName: string;
    enabled: boolean;
  };
};

export type ExecutionAiConnection = {
  id: number;
  userId: number;
  providerDefinition: {
    kind: string;
  };
  capabilities: unknown;
  secret: {
    id: number;
    ciphertext: Uint8Array;
    iv: Uint8Array;
    authTag: Uint8Array;
    keyVersion: string;
    purpose: string;
  } | null;
};

type ConnectionDatabase = {
  userAiConnection: {
    findMany(args: unknown): Promise<PublicAiConnection[]>;
    findFirst(args: unknown): Promise<PublicAiConnection | ExecutionAiConnection | null>;
    updateMany(args: unknown): Promise<{ count: number }>;
  };
};

const publicSelection = {
  id: true,
  status: true,
  authMethod: true,
  remoteAccountLabel: true,
  expiresAt: true,
  providerDefinition: {
    select: { kind: true, displayName: true, enabled: true },
  },
} as const;

export class OwnedResourceNotFoundError extends Error {
  constructor() {
    super("El recurso solicitado no existe o no está disponible.");
    this.name = "OwnedResourceNotFoundError";
  }
}

function requireActor(userId: number) {
  if (!userId) {
    throw new OwnedResourceNotFoundError();
  }
}

export class UserAiConnectionRepository {
  private readonly database: ConnectionDatabase;

  constructor(database: ConnectionDatabase) {
    this.database = database;
  }

  async listOwned(userId: number) {
    requireActor(userId);
    return this.database.userAiConnection.findMany({
      where: { userId },
      select: publicSelection,
      orderBy: { createdAt: "asc" },
    });
  }

  async getOwned(userId: number, connectionId: number) {
    requireActor(userId);
    const connection = await this.database.userAiConnection.findFirst({
      where: { id: connectionId, userId },
      select: publicSelection,
    });
    if (!connection) throw new OwnedResourceNotFoundError();
    return connection as PublicAiConnection;
  }

  async updateStatusOwned(
    userId: number,
    connectionId: number,
    status: "AVAILABLE" | "EXPIRED" | "REVOKED" | "ERROR",
  ) {
    requireActor(userId);
    const result = await this.database.userAiConnection.updateMany({
      where: { id: connectionId, userId },
      data: {
        status,
        revokedAt: status === "REVOKED" ? new Date() : undefined,
      },
    });
    if (result.count !== 1) throw new OwnedResourceNotFoundError();
    return this.getOwned(userId, connectionId);
  }

  async getExecutionMaterial(userId: number, connectionId: number) {
    requireActor(userId);
    const connection = await this.database.userAiConnection.findFirst({
      where: {
        id: connectionId,
        userId,
        status: "AVAILABLE",
        providerDefinition: { enabled: true },
      },
      select: {
        id: true,
        userId: true,
        providerDefinition: { select: { kind: true } },
        capabilities: true,
        secret: {
          select: {
            id: true,
            ciphertext: true,
            iv: true,
            authTag: true,
            keyVersion: true,
            purpose: true,
          },
        },
      },
    });
    if (!connection) throw new OwnedResourceNotFoundError();
    return connection as ExecutionAiConnection;
  }
}

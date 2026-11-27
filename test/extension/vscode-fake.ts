/** A tiny stand-in for the `vscode` module, enough to drive the host in tests. */
type Listener<T> = (e: T) => unknown;

export class EventEmitter<T> {
  private listeners: Listener<T>[] = [];
  event = (l: Listener<T>): { dispose(): void } => {
    this.listeners.push(l);
    return { dispose: () => (this.listeners = this.listeners.filter((x) => x !== l)) };
  };
  fire(e: T): void {
    for (const l of this.listeners) l(e);
  }
}

export class Uri {
  readonly path: string;
  constructor(path: string) {
    this.path = path;
  }
  static file(p: string): Uri {
    return new Uri(p);
  }
  static joinPath(base: Uri, ...parts: string[]): Uri {
    return new Uri([base.path, ...parts].join("/"));
  }
  toString(): string {
    return `vscode-resource:${this.path}`;
  }
}

export const ConfigurationTarget = { Global: 1 };

export const fake = {
  config: {} as Record<string, unknown>,
  commands: new Map<string, (...a: unknown[]) => unknown>(),
  executed: [] as string[],
  providers: new Map<string, { resolveWebviewView(v: unknown): void }>(),
  answers: [] as unknown[],
  messages: [] as string[],
  files: new Map<string, Uint8Array>(),
  configChanged: new EventEmitter<{ affectsConfiguration(s: string): boolean }>(),
  reset(): void {
    this.config = {};
    this.commands.clear();
    this.executed = [];
    this.providers.clear();
    this.answers = [];
    this.messages = [];
    this.files.clear();
  },
};

const answer = async (): Promise<unknown> => fake.answers.shift();

export const window = {
  registerWebviewViewProvider: (id: string, p: { resolveWebviewView(v: unknown): void }) => {
    fake.providers.set(id, p);
    return { dispose() {} };
  },
  showQuickPick: async (items: { label: string }[]) => {
    const want = await answer();
    return Array.isArray(want) ? items.filter((i) => want.includes(i.label)) : items.find((i) => i.label === want);
  },
  showInputBox: answer,
  showWarningMessage: async (msg: string) => {
    fake.messages.push(msg);
    return answer();
  },
  showInformationMessage: async (msg: string) => void fake.messages.push(msg),
  showErrorMessage: async (msg: string) => void fake.messages.push(msg),
  showSaveDialog: answer,
  showOpenDialog: answer,
};

export const commands = {
  registerCommand: (id: string, fn: (...a: unknown[]) => unknown) => {
    fake.commands.set(id, fn);
    return { dispose() {} };
  },
  executeCommand: async (id: string, ...args: unknown[]) => {
    fake.executed.push(id);
    return fake.commands.get(id)?.(...args);
  },
};

export const workspace = {
  workspaceFolders: undefined,
  getConfiguration: () => ({
    get: (k: string, fallback?: unknown) => (k in fake.config ? fake.config[k] : fallback),
    update: async (k: string, v: unknown) => {
      fake.config[k] = v;
      fake.configChanged.fire({ affectsConfiguration: (s: string) => s === "marshmeadow" });
    },
  }),
  onDidChangeConfiguration: fake.configChanged.event,
  onDidSaveTextDocument: (l: (e: unknown) => unknown) => diag.saved.event(l),
  fs: {
    writeFile: async (u: Uri, data: Uint8Array) => void fake.files.set(u.path, data),
    readFile: async (u: Uri) => fake.files.get(u.path) ?? new Uint8Array(),
  },
};

/** A fake WebviewView that records what the host posts. */
export function fakeView() {
  const received = new EventEmitter<unknown>();
  const visibility = new EventEmitter<void>();
  const view = {
    visible: true,
    posted: [] as unknown[],
    webview: {
      options: {} as unknown,
      html: "",
      cspSource: "vscode-webview://abc",
      asWebviewUri: (u: Uri) => u,
      postMessage: async (m: unknown) => void view.posted.push(m),
      onDidReceiveMessage: received.event,
    },
    onDidChangeVisibility: visibility.event,
    onDidDispose: new EventEmitter<void>().event,
    say: (m: unknown) => received.fire(m),
  };
  return view;
}

export class Memento {
  private data = new Map<string, unknown>();
  get<T>(k: string, fallback?: T): T | undefined {
    return (this.data.has(k) ? this.data.get(k) : fallback) as T | undefined;
  }
  async update(k: string, v: unknown): Promise<void> {
    this.data.set(k, v);
  }
}

export const l10n = {
  t: (message: string, ...args: unknown[]): string => message.replace(/\{(\d+)\}/g, (_, i: string) => String(args[Number(i)])),
};

export const env = { language: "en" };

export const DiagnosticSeverity = { Error: 0, Warning: 1, Information: 2, Hint: 3 };

export const diag = {
  current: [] as [Uri, { severity: number }[]][],
  changed: new EventEmitter<unknown>(),
  saved: new EventEmitter<unknown>(),
};

export const languages = {
  getDiagnostics: () => diag.current,
  onDidChangeDiagnostics: diag.changed.event,
};

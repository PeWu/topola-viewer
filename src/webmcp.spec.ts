import {afterEach, describe, expect, it, vi} from 'vitest';
import {WebMcpBridge} from './webmcp';
import {ModelContext, WebMcpTool} from './webmcp_types';

/**
 * A modelContext that behaves like the browser's: a tool stays until its signal is aborted,
 * a name can't be registered twice meanwhile, and unregisterTool (when present) needs its
 * receiver, as a native method does.
 */
function fakeModelContext({withUnregister}: {withUnregister: boolean}) {
  const tools = new Map<string, WebMcpTool>();
  const modelContext: ModelContext = {
    registerTool(tool, options) {
      if (tools.has(tool.name)) {
        throw new Error(`Duplicate tool name: ${tool.name}`);
      }
      tools.set(tool.name, tool);
      options?.signal?.addEventListener('abort', () => tools.delete(tool.name));
    },
  };
  if (withUnregister) {
    modelContext.unregisterTool = function (this: unknown, name: string) {
      if (this !== modelContext) throw new TypeError('Illegal invocation');
      tools.delete(name);
    };
  }
  return {modelContext, tools};
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('WebMcpBridge', () => {
  it('registers on document.modelContext, the surface Chrome ships', () => {
    const {modelContext, tools} = fakeModelContext({withUnregister: false});
    vi.stubGlobal('document', {modelContext});
    vi.stubGlobal('navigator', {});

    new WebMcpBridge().registerTools();

    expect(tools.size).toBeGreaterThan(0);
  });

  it('falls back to navigator.modelContext', () => {
    const {modelContext, tools} = fakeModelContext({withUnregister: true});
    vi.stubGlobal('document', {});
    vi.stubGlobal('navigator', {modelContext});

    new WebMcpBridge().registerTools();

    expect(tools.size).toBeGreaterThan(0);
  });

  it('removes its tools by aborting the signal, so registering again works', () => {
    const {modelContext, tools} = fakeModelContext({withUnregister: false});
    vi.stubGlobal('document', {modelContext});
    vi.stubGlobal('navigator', {});
    const bridge = new WebMcpBridge();

    // React's StrictMode runs the effect, its cleanup, then the effect again.
    bridge.registerTools();
    const count = tools.size;
    expect(count).toBeGreaterThan(0);
    bridge.unregisterTools();
    expect(tools.size).toBe(0);
    bridge.registerTools();

    expect(tools.size).toBe(count);
  });

  it('calls unregisterTool on its modelContext', () => {
    const {modelContext, tools} = fakeModelContext({withUnregister: true});
    const registerTool = modelContext.registerTool;
    // A polyfill that predates the signal option.
    modelContext.registerTool = (tool) => registerTool(tool);
    vi.stubGlobal('document', {});
    vi.stubGlobal('navigator', {modelContext});
    const bridge = new WebMcpBridge();

    bridge.registerTools();
    bridge.unregisterTools();

    expect(tools.size).toBe(0);
  });
});

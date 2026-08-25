import { lazy, Suspense } from 'react';

import { CommandMenuItemErrorBoundary } from '@/command-menu-item/display/components/CommandMenuItemErrorBoundary';
import { useUnmountCommand } from '@/command-menu-item/engine-command/hooks/useUnmountEngineCommand';
import { CommandComponentInstanceContext } from '@/command-menu-item/engine-command/states/contexts/CommandComponentInstanceContext';
import { headlessCommandContextApisState } from '@/command-menu-item/engine-command/states/headlessCommandContextApisState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type EngineComponentKey } from '~/generated-metadata/graphql';

// The command map statically reaches every headless command implementation
// (workflow diagram, exports, campaign composer, ...), which is far heavier
// than boot needs: it is only rendered once a command actually runs.
const EngineCommandComponent = lazy(() =>
  import('@/command-menu-item/engine-command/constants/EngineComponentKeyHeadlessComponentMap').then(
    (module) => ({
      default: ({
        engineComponentKey,
      }: {
        engineComponentKey: EngineComponentKey;
      }) => (
        <>{module.ENGINE_COMPONENT_KEY_COMPONENT_MAP[engineComponentKey]}</>
      ),
    }),
  ),
);

export const CommandRunner = () => {
  const headlessCommandContextApis = useAtomStateValue(
    headlessCommandContextApisState,
  );
  const unmountCommand = useUnmountCommand();

  return (
    <>
      {[...headlessCommandContextApis.entries()].map(
        ([commandMenuItemId, context]) => (
          <ContextStoreComponentInstanceContext.Provider
            key={commandMenuItemId}
            value={{ instanceId: context.contextStoreInstanceId }}
          >
            <CommandComponentInstanceContext.Provider
              value={{ instanceId: commandMenuItemId }}
            >
              <CommandMenuItemErrorBoundary
                shouldReportToSentry
                onError={() => unmountCommand(commandMenuItemId)}
              >
                <Suspense fallback={null}>
                  <EngineCommandComponent
                    engineComponentKey={context.engineComponentKey}
                  />
                </Suspense>
              </CommandMenuItemErrorBoundary>
            </CommandComponentInstanceContext.Provider>
          </ContextStoreComponentInstanceContext.Provider>
        ),
      )}
    </>
  );
};

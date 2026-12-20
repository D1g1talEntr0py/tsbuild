import type { FileSystemEvent, WatchrOptions } from '@d1g1tal/watchr';
import type { ExpandedModify, MarkRequired } from '../shared/utility-types';
import type { AbsolutePath } from '../shared/types';

type WatchOptions = ExpandedModify<Omit<WatchrOptions, 'handlers'>, { enabled: boolean, recursive?: boolean, persistent?: boolean, emitInitial?: boolean, ignore?: string[] }>;
type WatchConfiguration = MarkRequired<WatchOptions, 'recursive' | 'persistent' | 'emitInitial'>;
type PendingFileChange = { event: FileSystemEvent; path: AbsolutePath; nextPath?: AbsolutePath; };

export type { WatchOptions, WatchConfiguration, PendingFileChange };

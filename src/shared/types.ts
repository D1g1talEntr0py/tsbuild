import type { Brand } from './utility-types';

// Branded path types for type safety without runtime overhead

/** An absolute file system path (e.g., `/home/user/project`) */
type AbsolutePath = Brand<string, 'AbsolutePath'>;

/** A relative file system path (e.g., `./src` or `../lib`) */
type RelativePath = Brand<string, 'RelativePath'>;

/** A file system path that can be either absolute or relative */
type Path = AbsolutePath | RelativePath;
type PathDescriptor = string | AbsolutePath | RelativePath;
type ConditionalPath<T extends PathDescriptor> = T extends AbsolutePath ? AbsolutePath : T extends RelativePath ? RelativePath : string;
type JoinedPath<T extends PathDescriptor> = T extends AbsolutePath ? AbsolutePath : T extends RelativePath ? Path : string;
type AppendedPath<T extends PathDescriptor> = T extends AbsolutePath ? AbsolutePath : T extends RelativePath ? Path : string;

type JsonString<T> = Brand<string, T>;

type Pattern = string | RegExp;

type EntryPoints<out T extends string = string> = Record<string, T>;

type WrittenFile = { readonly path: RelativePath, readonly size: number };

interface Closable {
	close: () => void | Promise<void>;
}

type VoidFunction = () => void;

export type { AbsolutePath, RelativePath, Path, PathDescriptor, ConditionalPath, JoinedPath, AppendedPath, JsonString, Pattern, EntryPoints, WrittenFile, Closable, VoidFunction };

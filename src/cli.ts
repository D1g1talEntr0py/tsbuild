#!/usr/bin/env node
import { BuildError } from './shared/errors';
import { enableCompileCache } from 'node:module';
import { type ParseArgsConfig, parseArgs } from 'node:util';

const options = {
	help: { type: 'boolean', default: undefined, short: 'h', description: 'Show this help message' },
	version: { type: 'boolean', default: undefined, short: 'v', description: 'Show version number' },
	watch: { type: 'boolean', default: false, short: 'w', description: 'Watch for changes and rebuild' },
	project: { type: 'string', default: undefined, short: 'p', description: 'Project directory (defaults to current directory)' },
	noEmit: { type: 'boolean', default: undefined, short: 'n', description: 'Do not emit output files' },
	minify: { type: 'boolean', default: false, short: 'm', description: 'Minify the output' },
	outputStyle: { type: 'string', default: undefined, short: 's', description: 'Build report style (dashboard, pipeline, artifacts, summary, detailed; default: summary)' }
} as const;

const { values: { help, version, project, ...cli } } = parse({ options });

// Handle help option
if (help) {
	console.log('\ntsbuild - TypeScript build tool\n');
	console.log('Usage: tsbuild [options]\n');
	console.log('Options:');

	for (const [ long, { short, description } ] of Object.entries(options)) {
		console.log(`  ${`-${short}, --${long}`.padEnd(20)} ${description}`);
	}

	process.exitCode = 0;
} else if (version) {
	// Handle version option
	console.log(import.meta.env?.tsbuild_version ?? process.env['npm_package_version']);
	process.exitCode = 0;
} else {
	// Caches V8 bytecode for tsbuild and its dependencies (not build output), cutting module load time on later runs. NODE_DISABLE_COMPILE_CACHE=1 opts out.
	enableCompileCache();

	// Only the CLI owns the process: library consumers importing the package keep their own signal, exit and uncaught-exception handling.
	(await import('./runtime/process-manager')).processManager.install();

	// Use the project as a resource that will be automatically cleaned up when the process exits, unless in watch mode.
	try { await using _resource = await new (await import('./index')).TypeScriptProject(project, { cli }).build() } catch (error) {
		if (error instanceof BuildError) {
			console.error(error.message);
			process.exitCode = error.code;
		} else {
			console.error(error);
			process.exitCode = 1;
		}
	}
}

/**
 * Parses command-line arguments using the provided configuration.
 * ლ(ಠ益ಠლ) This is only needed because JavaScript erroneously allows users to throw anything and Node doesn't expose the error type when they absolutely should.
 * @param config The configuration object for parsing arguments.
 * @returns The parsed arguments or exits the process if parsing fails.
 */
function parse<T extends ParseArgsConfig>(config: T) {
	try { return parseArgs(config) } catch (error) {
		if (Error.isError(error) && 'code' in error) {
			console.error('\n' + error.message + '. Use --help to see available options\n');
		} else {
			console.error(error);
		}

		process.exit(1);
	}
}
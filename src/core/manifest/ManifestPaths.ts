import path from 'path';

/**
 * Centralized path management for Ghost OS manifests and configuration files.
 * This ensures consistency across validation tools, the server watcher, and integrity checks.
 */
export class ManifestPaths {
  /**
   * Root configuration directory containing all manifests and the lock file.
   */
  public static readonly CONFIG_DIR = path.join(process.cwd(), 'src', 'config');

  /**
   * Path to the manifest integrity lock file.
   */
  public static readonly LOCK_FILE = path.join(this.CONFIG_DIR, 'manifest-lock.json');

  /**
   * Directory containing atom definitions.
   */
  public static readonly ATOMS_DIR = path.join(this.CONFIG_DIR, 'atoms');

  /**
   * Calculates the relative path of a manifest file from the configuration root.
   * This relative path is used as the key in the manifest lock file.
   * 
   * @param filePath Absolute path to a manifest file.
   * @returns Relative path from CONFIG_DIR.
   */
  public static getRelativePath(filePath: string): string {
    return path.relative(this.CONFIG_DIR, filePath);
  }

  /**
   * Resolves a relative path from the configuration root to an absolute path.
   * 
   * @param relativePath Relative path from CONFIG_DIR.
   * @returns Absolute path.
   */
  public static getAbsolutePath(relativePath: string): string {
    return path.join(this.CONFIG_DIR, relativePath);
  }
}

/**
 * ANP-3x Capabilities Negotiation
 * Manages capability discovery and negotiation between ANP-3x agents
 */

export interface ANP3xCapabilities {
  anp: string;          // Standard ANP version (e.g., "1.0")
  "anp-3x": string;     // ANP-3x version (e.g., "0.1.0")
  extensions: string[]; // List of supported extensions
  wallet?: {
    address: string;
    networks: string[];
  };
}

export class CapabilitiesManager {
  private version = "0.1.0";
  private supportedExtensions: Set<string>;

  constructor() {
    this.supportedExtensions = new Set([
      "anp-3x:wallet",
      "anp-3x:wallet:eth",
      "anp-3x:wallet:base",
    ]);
  }

  /**
   * Register a new extension capability
   */
  registerExtension(extensionId: string): void {
    this.supportedExtensions.add(extensionId);
  }

  /**
   * Check if an extension is supported
   */
  supportsExtension(extensionId: string): boolean {
    return this.supportedExtensions.has(extensionId);
  }

  /**
   * Get capabilities for RPC response
   */
  async getCapabilities(walletAddress?: string, networks?: string[]): Promise<ANP3xCapabilities> {
    const capabilities: ANP3xCapabilities = {
      anp: "1.0",
      "anp-3x": this.version,
      extensions: Array.from(this.supportedExtensions),
    };

    // Include wallet info if available
    if (walletAddress && networks) {
      capabilities.wallet = {
        address: walletAddress,
        networks: networks,
      };
    }

    return capabilities;
  }

  /**
   * Handle getCapabilities RPC method
   */
  async handleGetCapabilities(walletInfo?: { address: string; networks: string[] }): Promise<ANP3xCapabilities> {
    return this.getCapabilities(
      walletInfo?.address,
      walletInfo?.networks
    );
  }

  /**
   * Get list of supported extensions
   */
  getSupportedExtensions(): string[] {
    return Array.from(this.supportedExtensions);
  }

  /**
   * Get ANP-3x version
   */
  getVersion(): string {
    return this.version;
  }
}

// Export singleton instance
export const capabilitiesManager = new CapabilitiesManager();

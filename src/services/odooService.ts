export interface OdooConfig {
    url: string;
    db: string;
    username: string;
    apiKey: string;
    token?: string;
    userId?: number;
    userName?: string;
}

const STORAGE_KEY = 'odoo_config';

export class OdooService {
    private config: OdooConfig | null = null;
    private uid: number | null = null;

    constructor(config?: OdooConfig) {
        if (config) {
            this.config = config;
        } else {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                this.config = JSON.parse(stored);
            }
        }
    }

    static getConfig(): OdooConfig | null {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : null;
    }

    static setConfig(config: OdooConfig) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    }

    static clearConfig() {
        localStorage.removeItem(STORAGE_KEY);
    }

    /**
     * Helper to parse JSON safely
     */
    private async safeJson(response: Response) {
        const text = await response.text();
        if (!text) {
            throw new Error(`Server returned an empty response (Status: ${response.status}). Ensure Odoo is running and accessible.`);
        }
        try {
            return JSON.parse(text);
        } catch (e) {
            console.error('JSON Parse Error. Server sent:', text);
            throw new Error(`Invalid JSON response from server. Check Odoo console for errors.`);
        }
    }

    async graphqlLogin(): Promise<{ success: boolean; token?: string; userId?: number; userName?: string; error?: string }> {
        if (!this.config) return { success: false, error: 'No config provided' };
        const query = `{
          login(
            vals: {
              email: "${this.config.username}"
              password: "${this.config.apiKey}"
              db: "${this.config.db || ''}"
            }
          ) {
            ApiToken {
              user_id {
                id
                name
                portal_user: share
              }
              token
              token_expire
            }
          }
        }`;

        try {
            const baseUrl = this.config.url || '';
            const dbParam = this.config.db ? `?db=${this.config.db}` : '';
            const response = await fetch(`${baseUrl}/graphql`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'text/plain',
                },
                body: JSON.stringify({ 
                    query,
                    auth: {
                        login: this.config.username,
                        password: this.config.apiKey,
                        db: this.config.db
                    }
                })
            });
            const text = await response.text();
            if (!text) throw new Error("Empty response");
            const data = JSON.parse(text);
            if (data.errors) {
                return { success: false, error: data.errors[0]?.message };
            }
            const tokenInfo = data.data?.login?.ApiToken;
            if (tokenInfo && tokenInfo.token) {
                return { 
                    success: true, 
                    token: tokenInfo.token,
                    userId: tokenInfo.user_id?.id,
                    userName: tokenInfo.user_id?.name
                };
            }
            return { success: false, error: 'Invalid login response' };
        } catch (e: any) {
             return { success: false, error: e.message };
        }
    }

    async graphqlLogout(): Promise<{ success: boolean; error?: string }> {
        const config = this.getConfigOrThrow();
        if (!config.userId) return { success: false, error: 'Not logged in' };
        const query = `{
          logout(
            vals: {
              user_id: ${config.userId}
            }
          ) {
            status
          }
        }`;

        try {
            const result = await this.graphqlCall(query);
            if (result?.logout?.status) {
                OdooService.clearConfig();
                this.config = null;
                return { success: true };
            }
            return { success: false, error: 'Logout failed' };
        } catch (e: any) {
             return { success: false, error: e.message };
        } finally {
            OdooService.clearConfig();
            this.config = null;
        }
    }

    static async testConnection(config: OdooConfig): Promise<{ success: boolean; error?: string }> {
        // Obsolete, left for reference but shouldn't be called directly for GraphQL login
        return { success: true };
    }


    private getConfigOrThrow(): OdooConfig {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            this.config = JSON.parse(stored);
        }
        if (!this.config) throw new Error('Odoo configuration not found. Please login.');
        return this.config;
    }

    async graphqlCall(query: string, variables: any = {}) {
        const config = this.getConfigOrThrow();
        try {
            const baseUrl = config.url || '';
            const dbParam = config.db ? `?db=${config.db}` : '';
            const response = await fetch(`${baseUrl}/graphql`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'text/plain',
                },
                body: JSON.stringify({
                    query,
                    variables: variables || {},
                    auth: {
                        login: config.username,
                        password: config.apiKey,
                        db: config.db
                    }
                }),
            });

            if (!response.ok) {
                const text = await response.text();
                console.error('Server error response:', text);
                throw new Error(`Server error (${response.status}): ${text.substring(0, 100) || response.statusText}`);
            }

            const text = await response.text();
            if (!text) {
                throw new Error(`Server returned an empty response (Status: ${response.status}). Ensure Odoo is running and accessible.`);
            }

            const data = JSON.parse(text);
            if (data.errors) {
                throw new Error(data.errors[0]?.message || 'GraphQL Error');
            }
            return data.data;
        } catch (e: any) {
            console.error('GraphQL Call Error:', e);
            throw e;
        }
    }

    // --- Compatibility Methods ---
    async authenticate(): Promise<number> { return this.uid || 1; }
    async jsonRpcCall(service: string, method: string, args: any[]): Promise<any> {
        // Fallback for non-GraphQL calls if absolutely necessary
        throw new Error(`JSON-RPC method ${method} is not directly supported. Use GraphQL business methods.`);
    }

    // --- Business Methods ---
    async fetchPickings(): Promise<any[]> {
        const config = this.getConfigOrThrow();
        const contextStr = JSON.stringify({
            contact_display: 'partner_address',
            user_id: config.userId
        }).replace(/"/g, '\\"');

        console.log(config);
        console.log('User ID:', config.userId);
        const domain = `["(\'user_id\', \'in\', [${config.userId}, False])"]`;

        const query = `{
            StockPicking(domain: ${domain}, context: "${contextStr}") {
                id name state priority scheduled_date origin weight move_ids_without_package { id }
                partner_id { id name } user_id { id name }
            }
        }`;
        const result = await this.graphqlCall(query);
        console.log('Raw fetchPickings result:', result);
        return (result?.StockPicking || []).map((p: any) => {
            // Internal Odoo 13 GraphQL returns Many2one as a list of 1 object: [{id, name}]
            const mapMany2one = (val: any) => {
                if (Array.isArray(val) && val.length > 0) {
                    if (typeof val[0] === 'object') return [val[0].id, val[0].name];
                    return val; // Already [id, name]
                }
                if (val && typeof val === 'object' && !Array.isArray(val)) return [val.id, val.name];
                return false;
            };

            return {
                ...p,
                partner_id: mapMany2one(p.partner_id),
                user_id: mapMany2one(p.user_id),
                move_ids_without_package: Array.isArray(p.move_ids_without_package) 
                    ? p.move_ids_without_package.map((m: any) => m.id)
                    : []
            };
        });
    }

    async fetchPickingById(id: number): Promise<any> {
        const config = this.getConfigOrThrow();
        const contextStr = JSON.stringify({
            contact_display: 'partner_address',
            user_id: config.userId
        }).replace(/"/g, '\\"');

        const query = `{
            StockPicking(domain: ["(\'id\', \'=\', ${id})", "(\'user_id\', \'in\', [${config.userId}, False])"], context: "${contextStr}") {
                id name state priority scheduled_date origin weight move_ids_without_package { id }
                partner_id { id name } user_id { id name }
            }
        }`;
        const result = await this.graphqlCall(query);
        console.log('Raw fetchPickingById result:', result);
        const p = result?.StockPicking?.[0];
        if (!p) return null;

        const mapMany2one = (val: any) => {
            if (Array.isArray(val) && val.length > 0) {
                if (typeof val[0] === 'object') return [val[0].id, val[0].name];
                return val; // Already [id, name]
            }
            if (val && typeof val === 'object' && !Array.isArray(val)) return [val.id, val.name];
            return false;
        };

        return {
            ...p,
            partner_id: mapMany2one(p.partner_id),
            user_id: mapMany2one(p.user_id),
            move_ids_without_package: Array.isArray(p.move_ids_without_package)
                ? p.move_ids_without_package.map((m: any) => m.id)
                : []
        };
    }

    async getPartnerDetails(partnerId: number) {
        const query = `{
            ResPartner(domain: ["(\'id\', \'=\', ${partnerId})"]) {
                id contact_address_complete phone
            }
        }`;
        const result = await this.graphqlCall(query);
        return result?.ResPartner?.[0] || {};
    }

    async fetchMoveDetails(moveIds: number[]) {
        const config = this.getConfigOrThrow();
        const contextStr = JSON.stringify({
            contact_display: 'partner_address',
            user_id: config.userId
        }).replace(/"/g, '\\"');

        const query = `{
            StockMove(domain: ["(\'id\', \'in\', ${JSON.stringify(moveIds)})"], context: "${contextStr}") {
                id product_id { id name } quantity_done product_uom_qty location_id { id name }
            }
        }`;
        const result = await this.graphqlCall(query);
        return (result?.StockMove || []).map((m: any) => {
            const mapMany2one = (val: any) => {
                if (Array.isArray(val) && val.length > 0) {
                    if (typeof val[0] === 'object') return [val[0].id, val[0].name];
                    return val;
                }
                if (val && typeof val === 'object' && !Array.isArray(val)) return [val.id, val.name];
                return false;
            };

            return {
                ...m,
                product_id: mapMany2one(m.product_id),
                location_id: mapMany2one(m.location_id)
            };
        });
    }

    async validatePicking(pickingId: number) {
        const mutation = `mutation {
            StockPicking(domain: ["(\'id\', \'=\', ${pickingId})"], vals: "{\\"state\\": \\"done\\"}") { id state }
        }`;
        const result = await this.graphqlCall(mutation);
        return result?.StockPicking;
    }

    async updateMoveQuantities(updates: { id: number, qty: number }[]) {
        const promises = updates.map(update => {
            const mutation = `mutation {
                StockMove(domain: ["(\'id\', \'=\', ${update.id})"], vals: "{\\"quantity_done\\": ${update.qty}}") { id }
            }`;
            return this.graphqlCall(mutation);
        });
        return await Promise.all(promises);
    }

    async uploadAttachment(resModel: string, resId: number, fileName: string, fileContent: string) {
        const mutation = `mutation {
            IrAttachment(vals: "{\\\"name\\\": \\\"${fileName}\\\", \\\"datas\\\": \\\"${fileContent}\\\", \\\"res_model\\\": \\\"${resModel}\\\", \\\"res_id\\\": ${resId}, \\\"type\\\": \\\"binary\\\"}") { id }
        }`;
        const result = await this.graphqlCall(mutation);
        return result?.IrAttachment;
    }
}

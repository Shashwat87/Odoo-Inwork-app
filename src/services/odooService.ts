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

    constructor(config?: OdooConfig) {
        if (config) {
            this.config = config;
        } else {
            this.config = OdooService.getConfig();
        }
    }

    // --- Configuration Static Methods ---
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

    // --- Internal Helpers ---
    private getConfigOrThrow(): OdooConfig {
        const config = OdooService.getConfig();
        if (!config) throw new Error('Odoo configuration not found. Please login.');
        this.config = config;
        return config;
    }

    /**
     * Internal helper to map Odoo Many2one fields which can be:
     * - [id, name] list
     * - {id, name} object (from some GraphQL versions)
     * - false
     */
    private mapMany2one(val: any): [number, string] | false {
        if (Array.isArray(val) && val.length >= 2) {
            return [val[0], val[1]];
        }
        if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'object') {
            return [val[0].id, val[0].name];
        }
        if (val && typeof val === 'object' && !Array.isArray(val)) {
            return [val.id, val.name];
        }
        return false;
    }

    private getContext(): string {
        const config = this.getConfigOrThrow();
        return JSON.stringify({
            contact_display: 'partner_address',
            user_id: config.userId
        }).replace(/"/g, '\\"');
    }

    /**
     * Centralized GraphQL call handler with improved error handling
     */
    async graphqlCall(query: string, variables: any = {}, useAuth: boolean = true) {
        let authHeader: any = {};
        let baseUrl = '';

        if (useAuth) {
            const config = this.getConfigOrThrow();
            baseUrl = config.url || '';
            authHeader = {
                login: config.username,
                password: config.apiKey,
                db: config.db
            };
        } else if (this.config) {
            baseUrl = this.config.url || '';
        }

        try {
            const response = await fetch(`${baseUrl}/graphql`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'text/plain',
                },
                body: JSON.stringify({
                    query,
                    variables: variables || {},
                    auth: useAuth ? authHeader : undefined
                }),
            });

            if (!response.ok) {
                const text = await response.text();
                throw new Error(`Server error (${response.status}): ${text.substring(0, 100) || response.statusText}`);
            }

            const text = await response.text();
            if (!text) throw new Error("Empty response from server");

            const data = JSON.parse(text);
            if (data.errors) {
                throw new Error(data.errors[0]?.message || 'GraphQL Error');
            }
            return data.data;
        } catch (e: any) {
            console.error('Odoo API Error:', e.message);
            throw e;
        }
    }

    // --- Authentication ---
    async graphqlLogin(): Promise<{ success: boolean; token?: string; userId?: number; userName?: string; error?: string }> {
        if (!this.config) return { success: false, error: 'No configuration provided' };

        const query = `{
          login(vals: { email: "${this.config.username}", password: "${this.config.apiKey}", db: "${this.config.db || ''}" }) {
            ApiToken {
              user_id { id name }
              token
            }
          }
        }`;

        try {
            // Login uses manual fetch because it doesn't have auth headers yet (it IS the auth)
            const result = await this.graphqlCall(query, {}, false);
            const tokenInfo = result?.login?.ApiToken;

            if (tokenInfo?.token) {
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
        try {
            const config = this.getConfigOrThrow();
            if (!config.userId) throw new Error('Not logged in');

            const query = `{ logout(vals: { user_id: ${config.userId} }) { status } }`;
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

    // --- Business Methods ---
    async fetchPickings(): Promise<any[]> {
        const config = this.getConfigOrThrow();
        const domain = `["(\'user_id\', \'in\', [${config.userId}, False])"]`;
        const query = `{
            StockPicking(domain: ${domain}, context: "${this.getContext()}") {
                id name state priority scheduled_date origin weight move_ids_without_package { id }
                partner_id { id name } user_id { id name }
            }
        }`;

        const result = await this.graphqlCall(query);
        return (result?.StockPicking || []).map((p: any) => ({
            ...p,
            partner_id: this.mapMany2one(p.partner_id),
            user_id: this.mapMany2one(p.user_id),
            move_ids_without_package: (p.move_ids_without_package || []).map((m: any) => m.id)
        }));
    }

    async fetchPickingById(id: number): Promise<any> {
        const config = this.getConfigOrThrow();
        const query = `{
            StockPicking(domain: ["(\'id\', \'=\', ${id})", "(\'user_id\', \'in\', [${config.userId}, False])"], context: "${this.getContext()}") {
                id name state priority scheduled_date origin weight move_ids_without_package { id }
                partner_id { id name } user_id { id name }
            }
        }`;

        const result = await this.graphqlCall(query);
        const p = result?.StockPicking?.[0];
        if (!p) return null;

        return {
            ...p,
            partner_id: this.mapMany2one(p.partner_id),
            user_id: this.mapMany2one(p.user_id),
            move_ids_without_package: (p.move_ids_without_package || []).map((m: any) => m.id)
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
        const query = `{
            StockMove(domain: ["(\'id\', \'in\', ${JSON.stringify(moveIds)})"], context: "${this.getContext()}") {
                id product_id { id name } quantity_done product_uom_qty location_id { id name }
            }
        }`;
        const result = await this.graphqlCall(query);
        return (result?.StockMove || []).map((m: any) => ({
            ...m,
            product_id: this.mapMany2one(m.product_id),
            location_id: this.mapMany2one(m.location_id)
        }));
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

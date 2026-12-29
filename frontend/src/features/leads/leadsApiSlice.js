import { apiSlice } from '../../app/api/apiSlice'; // Import Base API Slice

// Extend apiSlice to define endpoints
export const leadsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // 'getLeads' query endpoint
    getLeads: builder.query({
      query: (params) => ({
        url: '/leads',
        method: 'GET',
        params: params, // Pass query params (e.g., { search: '...' })
      }),
      // ✅ FIX: Safe Tag Generation
      providesTags: (result) => {
        if (result && result.data) {
          const leads = result.data.leads || result.data;
          if (Array.isArray(leads)) {
            return [
              ...leads.map(({ id }) => ({ type: 'Leads', id })),
              { type: 'Leads', id: 'LIST' },
            ];
          }
        }
        return [{ type: 'Leads', id: 'LIST' }];
      },
    }),
    getDashboardStatus: builder.query({
        query: () => '/dashboard/status',
        providesTags: [{ type: 'Leads', id: 'LIST' }],
    }),

    // 'getLeadById' query endpoint
    getLeadById: builder.query({
      query: (id) => `/leads/${id}`,
      providesTags: (result, error, id) => [{ type: 'Leads', id: Number(id) }],
    }),

    // 'createLead' mutation endpoint
    createLead: builder.mutation({
      query: (leadData) => ({
        url: '/leads',
        method: 'POST',
        body: leadData,
      }),
      // Invalidate 'Leads' list when new lead is created
      invalidatesTags: ['Leads'],
    }),

    // 'updateLead' mutation endpoint
    updateLead: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/leads/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Leads', 'Activities'],
    }),

    // 'deleteLead' mutation endpoint
    deleteLead: builder.mutation({
      query: (id) => ({
        url: `/leads/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Leads', id: 'LIST' }],
    }),
  }),
});

// Export hooks
export const {
  useGetLeadsQuery,
  useGetLeadByIdQuery,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useDeleteLeadMutation,
  useGetDashboardStatusQuery
} = leadsApiSlice;
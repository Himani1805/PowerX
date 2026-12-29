import { apiSlice } from '../../app/api/apiSlice';
import { activitiesApiSlice } from '../activities/activitiesApiSlice';

// Every page reads this one cached list, so navigation, search and paging need no extra requests.
export const ALL_LEADS = { page: 1, limit: 1000 };

const patchLeads = (dispatch, recipe) =>
  dispatch(leadsApiSlice.util.updateQueryData('getLeads', ALL_LEADS, (draft) => recipe(draft.data)));

export const leadsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getLeads: builder.query({
      query: (params) => ({ url: '/leads', method: 'GET', params }),
      providesTags: [{ type: 'Leads', id: 'LIST' }],
    }),

    createLead: builder.mutation({
      query: (leadData) => ({ url: '/leads', method: 'POST', body: leadData }),
      async onQueryStarted(leadData, { dispatch, getState, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const user = getState().auth.user;
          const lead = { owner: { name: user?.name, role: user?.role }, ...data.data };
          patchLeads(dispatch, (leads) => { leads.unshift(lead); });
        } catch {
          // The caller shows the error.
        }
      },
    }),

    updateLead: builder.mutation({
      query: ({ id, ...data }) => ({ url: `/leads/${id}`, method: 'PATCH', body: data }),
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          patchLeads(dispatch, (leads) => {
            const lead = leads.find((item) => item.id === Number(id));
            if (lead) Object.assign(lead, data.data);
          });
          if (data.activity) {
            const prepend = (draft) => { draft.data.activities.unshift(data.activity); };
            dispatch(activitiesApiSlice.util.updateQueryData('getAllActivities', undefined, prepend));
            dispatch(activitiesApiSlice.util.updateQueryData('getActivities', Number(id), prepend));
          } else if (!('activity' in data)) {
            dispatch(apiSlice.util.invalidateTags(['Activities']));
          }
        } catch {
          // The caller shows the error.
        }
      },
    }),

    deleteLead: builder.mutation({
      query: (id) => ({ url: `/leads/${id}`, method: 'DELETE' }),
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        const patch = patchLeads(dispatch, (leads) => {
          const index = leads.findIndex((item) => item.id === Number(id));
          if (index !== -1) leads.splice(index, 1);
        });
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
    }),
  }),
});

export const {
  useGetLeadsQuery,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useDeleteLeadMutation,
} = leadsApiSlice;

export const useAllLeads = () => useGetLeadsQuery(ALL_LEADS);

export const useLead = (id) => {
  const { data, isLoading } = useAllLeads();
  const lead = data?.data?.find((item) => item.id === Number(id));
  return { lead, isLoading };
};

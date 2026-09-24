function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your fleet" className="flex h-screen w-full bg-gray-50">
      <aside className="flex w-64 flex-col gap-6 border-r border-gray-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded bg-blue-600 font-bold text-white">
            F
          </span>
          <div>
            <strong className="block text-sm font-medium text-gray-900">FleetGlance</strong>
            <small className="block text-xs text-gray-500">Vehicle operations</small>
          </div>
        </div>

        <nav aria-label="Primary navigation" className="mt-6 flex flex-col gap-4">
          <span className="h-4 w-11/12 animate-pulse rounded bg-gray-200" />
          <span className="h-4 w-5/6 animate-pulse rounded bg-gray-200" />
          <span className="h-4 w-4/5 animate-pulse rounded bg-gray-200" />
        </nav>

        <div className="mt-auto flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-green-500" />
          <span className="h-4 w-3/4 animate-pulse rounded bg-gray-200" />
        </div>
      </aside>

      <main className="flex flex-1 flex-col bg-white">
        <div className="flex h-16 items-center justify-end border-b border-gray-200 px-6">
          <div className="flex items-center gap-3">
            <span className="h-10 w-10 animate-pulse rounded-full bg-gray-200" />
            <div className="flex flex-col gap-2">
              <span className="block h-3 w-32 animate-pulse rounded bg-gray-200" />
              <span className="block h-3 w-20 animate-pulse rounded bg-gray-200" />
            </div>
          </div>
        </div>

        <div className="px-6 py-8">
          <div className="flex flex-col gap-4">
            <div className="h-4 w-16 animate-pulse rounded bg-gray-200" />
            <div className="h-12 w-5/12 animate-pulse rounded bg-gray-200" />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4 px-6">
          {Array.from({ length: 4 }, (statItem, index) => (
            <article className="flex flex-col gap-2 rounded-lg border border-gray-200 p-4" key={index}>
              <span className="h-4 w-1/2 animate-pulse rounded bg-gray-200" />
              <span className="h-4 w-2/5 animate-pulse rounded bg-gray-200" />
            </article>
          ))}
        </div>

        <div className="mt-8 flex-1 px-6">
          <table aria-hidden="true" className="w-full border-collapse text-left">
            <thead>
              <tr>
                {Array.from({ length: 4 }, (headerItem, index) => (
                  <th className="border-b border-gray-200 py-3" key={index}>
                    <span className="block h-4 w-3/5 animate-pulse rounded bg-gray-200" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 4 }, (rowItem, rowIndex) => (
                <tr key={rowIndex}>
                  {Array.from({ length: 4 }, (cellItem, cellIndex) => (
                    <td className="border-b border-gray-200 py-4" key={cellIndex}>
                      <span className="block h-4 w-2/3 animate-pulse rounded bg-gray-200" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

function Loading() {
  return <DashboardSkeleton />;
}

export default Loading;

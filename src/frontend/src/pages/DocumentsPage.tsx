import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText } from "lucide-react";
import { useGetAllDocuments } from "../hooks/useQueries";

export default function DocumentsPage() {
  const { data: documents = [] } = useGetAllDocuments();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Документы</h1>
        <p className="text-muted-foreground">
          Централизованное хранилище документов
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Все документы</CardTitle>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Документы еще не загружены</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {documents.map((doc, index) => (
                <Card
                  key={`doc-${index}-${doc.getDirectURL().slice(-20)}`}
                  className="hover:bg-accent/50 transition-colors"
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <FileText className="h-8 w-8 text-blue-600" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">
                          Документ {index + 1}
                        </p>
                        <a
                          href={doc.getDirectURL()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:underline"
                        >
                          Открыть
                        </a>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

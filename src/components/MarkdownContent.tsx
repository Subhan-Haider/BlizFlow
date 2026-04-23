import ReactMarkdown from 'react-markdown';

interface MarkdownContentProps {
    content: string;
    className?: string;
}

export default function MarkdownContent({ content, className = '' }: MarkdownContentProps) {
    return (
        <div className={`prose prose-sm max-w-none dark:prose-invert ${className}`}>
            <ReactMarkdown
                components={{
                    h1: ({ node, ...props }) => <h1 className="text-xl font-bold mb-3 text-foreground" {...props} />,
                    h2: ({ node, ...props }) => <h2 className="text-lg font-bold mb-2 text-foreground" {...props} />,
                    h3: ({ node, ...props }) => <h3 className="text-base font-bold mb-2 text-foreground" {...props} />,
                    p: ({ node, ...props }) => <p className="mb-2" {...props} />,
                    strong: ({ node, ...props }) => <strong className="font-bold text-foreground" {...props} />,
                    em: ({ node, ...props }) => <em className="italic" {...props} />,
                    ul: ({ node, ...props }) => <ul className="list-disc pl-5 mb-2 space-y-1" {...props} />,
                    ol: ({ node, ...props }) => <ol className="list-decimal pl-5 mb-2 space-y-1" {...props} />,
                    li: ({ node, ...props }) => <li className="mb-0.5" {...props} />,
                    a: ({ node, ...props }) => <a className="text-primary hover:underline" {...props} />,
                    code: ({ node, inline, ...props }: any) =>
                        inline
                            ? <code className="bg-muted px-1 py-0.5 rounded text-sm font-mono" {...props} />
                            : <code className="block bg-muted p-2 rounded text-sm font-mono overflow-x-auto" {...props} />,
                    blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-primary pl-4 italic my-2" {...props} />,
                }}
            >
                {content}
            </ReactMarkdown>
        </div>
    );
}

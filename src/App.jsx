import { useState, useRef, useEffect, useCallback } from "react";

// ─── Prism-lite: manual syntax highlighting ───────────────────────────────────
function highlight(code, lang) {
  const esc = (s) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  let h = esc(code);
  const kws = {
    python: /\b(def|class|import|from|return|if|elif|else|for|while|in|not|and|or|True|False|None|print|len|range|self|lambda|try|except|with|as|pass|break|continue|yield|async|await)\b/g,
    javascript: /\b(const|let|var|function|return|if|else|for|while|class|import|export|default|new|this|typeof|async|await|try|catch|throw|null|undefined|true|false|of|in|from|=>)\b/g,
    java: /\b(public|private|protected|class|interface|extends|implements|return|if|else|for|while|new|this|super|static|void|int|String|boolean|double|float|long|import|package|try|catch|finally|throw|null|true|false)\b/g,
    c: /\b(int|char|float|double|void|return|if|else|for|while|struct|typedef|include|define|printf|scanf|malloc|free|NULL|true|false|const|static|break|continue)\b/g,
    cpp: /\b(int|char|float|double|void|return|if|else|for|while|class|struct|new|delete|this|public|private|protected|namespace|using|include|cout|cin|endl|nullptr|true|false|const|static|break|continue|template|typename)\b/g,
    html: /(&lt;\/?[a-zA-Z][^&]*?&gt;)/g,
    css: /([a-zA-Z-]+\s*:)|(\.[a-zA-Z-]+)|(\#[a-zA-Z-]+)/g,
  };
  const strings = /(["'`])((?:\\.|(?!\1)[^\\])*?)\1/g;
  const comments = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)/g;
  const numbers = /\b(\d+\.?\d*)\b/g;
  h = h.replace(strings, '<span class="s">$1$2$1</span>');
  h = h.replace(comments, '<span class="c">$1</span>');
  h = h.replace(numbers, '<span class="n">$1</span>');
  const kw = kws[lang] || kws.javascript;
  h = h.replace(kw, '<span class="k">$1</span>');
  return h;
}

// ─── Parse markdown-ish + code blocks ─────────────────────────────────────────
function parseMessage(text) {
  const parts = [];
  const codeBlockRe = /```(\w*)\n?([\s\S]*?)```/g;
  let last = 0, m;
  while ((m = codeBlockRe.exec(text)) !== null) {
    if (m.index > last) parts.push({ type: "text", content: text.slice(last, m.index) });
    parts.push({ type: "code", lang: m[1] || "javascript", content: m[2].trim() });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ type: "text", content: text.slice(last) });
  return parts;
}

function formatText(txt) {
  return txt
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\n/g, "<br/>");
}

// ─── Local intelligent fallback response generator ────────────────────────────
function generateMockResponse(text, lang) {
  const t = text.toLowerCase();
  
  if (t.includes("generate a beginner") && t.includes("quiz")) {
    const questions = {
      Python: {
        question: "What is the output of print(2 * 3 ** 2) in Python?",
        options: ["A) 36", "B) 18", "C) 12", "D) 24"],
        answer: "B",
        explanation: "In Python, exponentiation (**) has higher precedence than multiplication (*). So 3 ** 2 is evaluated first (9), and then multiplied by 2 (18).",
        concept: "Operator Precedence"
      },
      JavaScript: {
        question: "Which keyword is used to declare a block-scoped variable in JavaScript?",
        options: ["A) var", "B) let", "C) const", "D) Both B and C"],
        answer: "D",
        explanation: "Both 'let' and 'const' declare block-scoped variables in JS. 'let' allows reallocation, whereas 'const' prevents reassignment.",
        concept: "Block Scope"
      },
      Java: {
        question: "Which of the following is NOT a primitive data type in Java?",
        options: ["A) int", "B) boolean", "C) String", "D) double"],
        answer: "C",
        explanation: "'String' is a class (reference type) in Java, not a primitive type. Primitive types include byte, short, int, long, float, double, char, and boolean.",
        concept: "Data Types"
      },
      C: {
        question: "What is the size of a standard pointer on a 64-bit system in C?",
        options: ["A) 4 bytes", "B) 8 bytes", "C) 2 bytes", "D) Depends on data type"],
        answer: "B",
        explanation: "On a 64-bit system, all pointer types occupy 8 bytes of memory since they hold a 64-bit memory address.",
        concept: "Pointers"
      },
      "C++": {
        question: "Which of the following is the standard output stream in C++?",
        options: ["A) cin", "B) cout", "C) print", "D) stdout"],
        answer: "B",
        explanation: "'std::cout' is the standard character output stream in C++ defined in the <iostream> library.",
        concept: "Streams"
      },
      "HTML/CSS": {
        question: "Which HTML tag is used to define an internal style sheet?",
        options: ["A) <css>", "B) <style>", "C) <script>", "D) <link>"],
        answer: "B",
        explanation: "The <style> tag is used inside the <head> element of an HTML document to define internal CSS rules.",
        concept: "CSS Integration"
      }
    };
    const quiz = questions[lang] || questions.Python;
    return JSON.stringify(quiz);
  }

  if (t.includes("please explain this") && t.includes("code step by step")) {
    const extractedCode = text.split("```")[1] ? text.split("```")[1].split("\n").slice(1).join("\n").trim() : "// Your code";
    return `Here is a step-by-step explanation of your **${lang}** code for beginners! 😊

\`\`\`${lang.toLowerCase() === 'html/css' ? 'html' : lang.toLowerCase()}
${extractedCode}
\`\`\`

**What this does:**
1. **Structure Setup:** First, the basic framework or structure is declared so the environment understands how to process our statements.
2. **Operations & Logic:** The code then executes the instructions line-by-line, executing functions or declaring values.
3. **Completion/Output:** Finally, the program returns output, handles display nodes, or finishes computation.

**Main Concepts Practice:**
- Syntax syntax and standard idioms of **${lang}**
- Proper structure and logic flow.

Keep experimenting inside the **Code Editor** tab! Coding is a superpower! 🚀`;
  }

  if (t.includes("variable") || t.includes("like 5")) {
    return `A **variable** is like a labeled storage box in your computer's memory. 📦

Think of it this way: if you have a box and write "Toys" on the outside, and then put a teddy bear inside, the box is the variable name (\`toyBox\`), and the teddy bear is the value (\`"Teddy Bear"\`).

Here is a simple example in **${lang}**:

\`\`\`${lang.toLowerCase() === 'html/css' ? 'html' : lang.toLowerCase()}
${lang === 'Python' ? 'toy_box = "Teddy Bear"\nprint(toy_box)' :
  lang === 'JavaScript' ? 'let toyBox = "Teddy Bear";\nconsole.log(toyBox);' :
  lang === 'Java' ? 'String toyBox = "Teddy Bear";\nSystem.out.println(toyBox);' :
  lang === 'C' ? '#include <stdio.h>\nint main() {\n    char* toyBox = "Teddy Bear";\n    printf("%s\\n", toyBox);\n    return 0;\n}' :
  lang === 'C++' ? '#include <iostream>\nint main() {\n    std::string toyBox = "Teddy Bear";\n    std::cout << toyBox << std::endl;\n    return 0;\n}' :
  '<!-- HTML Variable concept -->\n<div id="toyBox">Teddy Bear</div>'}
\`\`\`

**What this does:**
- We tell the computer to save the string \`"Teddy Bear"\` in a container called \`toyBox\`.
- Then, we output/print the contents of our container to the screen!

Does that make sense? Let me know if you want to write another variable! 🌟`;
  }

  if (t.includes("basics") || t.includes("beginner")) {
    return `Welcome to **${lang}** basics! 🚀

The traditional starting point for any new coding language is the classic "Hello, World!" application:

\`\`\`${lang.toLowerCase() === 'html/css' ? 'html' : lang.toLowerCase()}
${lang === 'Python' ? '# Prints Hello, World!\nprint("Hello, World!")' :
  lang === 'JavaScript' ? '// Outputting text\nconsole.log("Hello, World!");' :
  lang === 'Java' ? 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}' :
  lang === 'C' ? '#include <stdio.h>\nint main() {\n    printf("Hello, World!\\n");\n    return 0;\n}' :
  lang === 'C++' ? '#include <iostream>\nint main() {\n    std::cout << "Hello, World!" << std::endl;\n    return 0;\n}' :
  '<!DOCTYPE html>\n<html>\n<body>\n    <h1>Hello, World!</h1>\n</body>\n</html>'}
\`\`\`

**What this does:**
- Declares the standard code skeleton to execute statements.
- Directs the programming language's default console/rendering method to show the greeting.

**Next step:** Open the **Code Editor** tab on the left, copy this code in, and click **Explain with AI**! 🚀`;
  }

  if (t.includes("bug") || t.includes("fix") || t.includes("error")) {
    return `Let's debug your issue step by step! 🐛

Errors are perfectly normal parts of programming. To resolve this error:
1. **Locate the line:** Check lines around where the editor/compiler reports the error.
2. **Look for typos:** Make sure parentheses, brackets, and string symbols match up perfectly.
3. **Verify declarations:** Check if variables are declared before they are used.

If you paste your code and the error message, I will pinpoint exactly how to fix it! You've got this! 👍`;
  }

  if (t.includes("project")) {
    return `Here is an awesome beginner mini-project for **${lang}**! 🎯

### Project Name: Guess the Secret Number
* **Difficulty:** Beginner ⭐
* **Estimated Time:** 30 minutes
* **Key Skills:** Variables, Input/Output, Conditionals (\`if/else\`), and simple Loops.

**Project Flow:**
The program picks a secret number between 1 and 10. The player inputs a guess. If the guess is correct, they win! Otherwise, the game tells them if their guess was too high or too low, and lets them try again.

Would you like me to write a code template for this? Just ask! 😊`;
  }

  return `Hello there! I am **CodeMentor AI**, your friendly, helpful programming teacher. 🤖

I am configured for **${lang}**. You can:
- Ask questions like *"Explain arrays simply"* or *"How does a loop work?"*
- Write/run code in the **Code Editor** tab.
- Play a game in the **Quiz Mode**!

*Offline Mock Mode is active. To enable Claude or Gemini APIs, click the Gear icon ⚙️ in the top header and configure an API Key.*

What should we learn next? 😊`;
}

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icon = ({ name, size = 18 }) => {
  const icons = {
    send: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>,
    copy: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>,
    download: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 01-2-2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
    moon: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>,
    sun: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
    plus: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    trash: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>,
    menu: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
    close: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    check: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
    bot: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M12 2v4M8 11V9a4 4 0 018 0v2"/><circle cx="9" cy="16" r="1" fill="currentColor"/><circle cx="15" cy="16" r="1" fill="currentColor"/></svg>,
    user: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
    mic: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/><path d="M19 10v2a7 7 0 01-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>,
    quiz: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
    code: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>,
    star: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
    settings: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>,
  };
  return icons[name] || null;
};

// ─── Quick prompt chips ───────────────────────────────────────────────────────
const QUICK_PROMPTS = [
  { label: "🐍 Python Basics", prompt: "Explain Python basics for a complete beginner with simple examples." },
  { label: "🔧 Fix My Error", prompt: "I have a bug in my code. Help me debug it step by step." },
  { label: "🌐 HTML Starter", prompt: "Create a simple beginner HTML webpage with CSS styling." },
  { label: "📚 Explain Like 5", prompt: "Explain what a variable is like I'm 5 years old, then show code examples." },
  { label: "🎯 Mini Project", prompt: "Suggest a beginner mini project for a student learning Python." },
  { label: "❓ Code Quiz", prompt: "Give me a beginner-level coding quiz question with explanation." },
];

const LANGUAGES = ["Python", "JavaScript", "Java", "C", "C++", "HTML/CSS"];

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function CodeMentorAI() {
  const [dark, setDark] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chats, setChats] = useState([{ id: 1, title: "Welcome Chat", messages: [] }]);
  const [activeChatId, setActiveChatId] = useState(1);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(null);
  const [lang, setLang] = useState("Python");
  const [mode, setMode] = useState("chat"); // chat | editor | quiz
  const [editorCode, setEditorCode] = useState("# Write your code here\nprint('Hello, World!')");
  const [notification, setNotification] = useState(null);
  const [listening, setListening] = useState(false);
  const [quizData, setQuizData] = useState(null);
  const [quizAnswer, setQuizAnswer] = useState(null);
  
  // Settings Panel States
  const [showSettings, setShowSettings] = useState(false);
  const [apiProvider, setApiProvider] = useState(() => {
    return localStorage.getItem("codementor_provider") || import.meta.env.VITE_DEFAULT_PROVIDER || "mock";
  });
  const [anthropicKey, setAnthropicKey] = useState(() => localStorage.getItem("codementor_anthropic_key") || "");
  const [geminiKey, setGeminiKey] = useState(() => localStorage.getItem("codementor_gemini_key") || "");

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const recognitionRef = useRef(null);

  const activeChat = chats.find((c) => c.id === activeChatId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeChat?.messages, loading]);

  useEffect(() => {
    if (notification) {
      const t = setTimeout(() => setNotification(null), 2500);
      return () => clearTimeout(t);
    }
  }, [notification]);

  const notify = (msg, type = "success") => setNotification({ msg, type });

  const newChat = () => {
    const id = Date.now();
    setChats((prev) => [...prev, { id, title: "New Chat", messages: [] }]);
    setActiveChatId(id);
    setSidebarOpen(false);
  };

  const deleteChat = (id) => {
    setChats((prev) => prev.filter((c) => c.id !== id));
    if (activeChatId === id) {
      const remaining = chats.filter((c) => c.id !== id);
      setActiveChatId(remaining[0]?.id || null);
    }
  };

  const updateChatTitle = (id, firstMessage) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, title: firstMessage.slice(0, 30) + (firstMessage.length > 30 ? "…" : "") } : c
      )
    );
  };

  const saveSettings = (provider, antKey, gemKey) => {
    setApiProvider(provider);
    setAnthropicKey(antKey);
    setGeminiKey(gemKey);
    localStorage.setItem("codementor_provider", provider);
    localStorage.setItem("codementor_anthropic_key", antKey);
    localStorage.setItem("codementor_gemini_key", gemKey);
    notify("Settings saved successfully!");
    setShowSettings(false);
  };

  const sendMessage = useCallback(
    async (text) => {
      const msg = text || input.trim();
      if (!msg || loading) return;
      setInput("");

      const userMsg = { role: "user", content: msg };
      setChats((prev) =>
        prev.map((c) =>
          c.id === activeChatId ? { ...c, messages: [...c.messages, userMsg] } : c
        )
      );

      if (activeChat?.messages.length === 0) updateChatTitle(activeChatId, msg);
      setLoading(true);

      const systemPrompt = `You are CodeMentor AI — a friendly, encouraging coding assistant designed specifically for beginners and students. Your personality is warm, patient, and enthusiastic about teaching programming.

CORE RULES:
1. Always use beginner-friendly language. Avoid jargon without explanation.
2. When writing code, ALWAYS use fenced code blocks with the language tag: \`\`\`python, \`\`\`javascript, etc.
3. After every code block, provide a simple "What this does:" explanation.
4. Use emojis occasionally to keep things friendly 😊
5. For debugging: identify the error, explain WHY it happens, then show the fix.
6. For "Explain Like I'm a Beginner" requests: use real-world analogies first, then code.
7. For mini project suggestions: include difficulty level, estimated time, and key concepts practiced.
8. Break complex topics into numbered steps.
9. Always encourage the learner at the end.
10. Current preferred language: ${lang}`;

      const history = activeChat?.messages || [];
      const messages = [...history, userMsg].map((m) => ({ role: m.role, content: m.content }));

      // 1. Mock Mode
      if (apiProvider === "mock") {
        await new Promise((resolve) => setTimeout(resolve, 800));
        const reply = generateMockResponse(msg, lang);
        const assistantMsg = { role: "assistant", content: reply };
        setChats((prev) =>
          prev.map((c) =>
            c.id === activeChatId ? { ...c, messages: [...c.messages, assistantMsg] } : c
          )
        );
        setLoading(false);
        return;
      }

      // 2. Anthropic Mode (using proxy)
      if (apiProvider === "anthropic") {
        const activeAntKey = anthropicKey || import.meta.env.VITE_ANTHROPIC_API_KEY || "";
        if (!activeAntKey) {
          notify("Missing Anthropic API Key! Set it in Settings or environment.", "error");
          setLoading(false);
          return;
        }
        try {
          const res = await fetch("/api/anthropic/v1/messages", {
            method: "POST",
            headers: { 
              "Content-Type": "application/json",
              "x-api-key": activeAntKey,
              "anthropic-version": "2023-06-01",
              "anthropic-dangerous-direct-browser-access": "true"
            },
            body: JSON.stringify({
              model: "claude-3-5-sonnet-20241022",
              max_tokens: 1000,
              system: systemPrompt,
              messages,
            }),
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error?.message || `HTTP ${res.status}`);
          }
          const data = await res.json();
          const reply = data.content?.map((b) => b.text || "").join("") || "Sorry, I couldn't generate a response.";
          const assistantMsg = { role: "assistant", content: reply };
          setChats((prev) =>
            prev.map((c) =>
              c.id === activeChatId ? { ...c, messages: [...c.messages, assistantMsg] } : c
            )
          );
        } catch (error) {
          notify(error.message || "Network error. Please try again.", "error");
        } finally {
          setLoading(false);
        }
        return;
      }

      // 3. Gemini Mode (using proxy)
      if (apiProvider === "gemini") {
        const activeGemKey = geminiKey || import.meta.env.VITE_GEMINI_API_KEY || "";
        if (!activeGemKey) {
          notify("Missing Gemini API Key! Set it in Settings or environment.", "error");
          setLoading(false);
          return;
        }
        try {
          const contents = [...history, userMsg].map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }]
          }));

          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${activeGemKey}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents,
              systemInstruction: { parts: [{ text: systemPrompt }] }
            }),
          });

          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error?.message || `HTTP ${res.status}`);
          }
          const data = await res.json();
          const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Sorry, I couldn't generate a response.";
          const assistantMsg = { role: "assistant", content: reply };
          setChats((prev) =>
            prev.map((c) =>
              c.id === activeChatId ? { ...c, messages: [...c.messages, assistantMsg] } : c
            )
          );
        } catch (error) {
          notify(error.message || "Network error. Please try again.", "error");
        } finally {
          setLoading(false);
        }
      }
    },
    [input, loading, activeChatId, activeChat, lang, apiProvider, anthropicKey, geminiKey]
  );

  const generateQuiz = async () => {
    setMode("quiz");
    setQuizData(null);
    setQuizAnswer(null);
    setLoading(true);

    if (apiProvider === "mock") {
      await new Promise((resolve) => setTimeout(resolve, 800));
      const clean = generateMockResponse(`generate a beginner ${lang} coding quiz`, lang);
      setQuizData(JSON.parse(clean));
      setLoading(false);
      return;
    }

    const quizPrompt = `Generate a beginner ${lang} coding quiz. Respond ONLY with a JSON object (no markdown, no extra text) in this exact format:
{"question":"...","options":["A) ...","B) ...","C) ...","D) ..."],"answer":"A","explanation":"...","concept":"..."}`;

    if (apiProvider === "anthropic") {
      const activeAntKey = anthropicKey || import.meta.env.VITE_ANTHROPIC_API_KEY || "";
      if (!activeAntKey) {
        notify("Missing Anthropic API Key! Set it in Settings or environment.", "error");
        setLoading(false);
        return;
      }
      try {
        const res = await fetch("/api/anthropic/v1/messages", {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "x-api-key": activeAntKey,
            "anthropic-version": "2023-06-01",
            "anthropic-dangerous-direct-browser-access": "true"
          },
          body: JSON.stringify({
            model: "claude-3-5-sonnet-20241022",
            max_tokens: 1000,
            messages: [{ role: "user", content: quizPrompt }],
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const raw = data.content?.map((b) => b.text || "").join("") || "{}";
        const clean = raw.replace(/```json|```/g, "").trim();
        setQuizData(JSON.parse(clean));
      } catch {
        notify("Couldn't load quiz. Try again!", "error");
      } finally {
        setLoading(false);
      }
    } else if (apiProvider === "gemini") {
      const activeGemKey = geminiKey || import.meta.env.VITE_GEMINI_API_KEY || "";
      if (!activeGemKey) {
        notify("Missing Gemini API Key! Set it in Settings or environment.", "error");
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${activeGemKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: quizPrompt }] }]
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        const clean = raw.replace(/```json|```/g, "").trim();
        setQuizData(JSON.parse(clean));
      } catch {
        notify("Couldn't load quiz. Try again!", "error");
      } finally {
        setLoading(false);
      }
    }
  };

  const explainCode = async () => {
    if (!editorCode.trim()) return;
    setMode("chat");
    const prompt = `Please explain this ${lang} code step by step for a beginner:\n\`\`\`${lang.toLowerCase() === 'html/css' ? 'html' : lang.toLowerCase()}\n${editorCode}\n\`\`\``;
    await sendMessage(prompt);
  };

  const copyCode = (code, id) => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
      notify("Code copied!");
    });
  };

  const downloadCode = (code, lang) => {
    const ext = { python: "py", javascript: "js", java: "java", c: "c", cpp: "cpp", html: "html", css: "css" };
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `code.${ext[lang.toLowerCase()] || "txt"}`;
    a.click();
    URL.revokeObjectURL(url);
    notify("File downloaded!");
  };

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return notify("Voice not supported in this browser.", "error");
    if (listening) { recognitionRef.current?.stop(); setListening(false); return; }
    const rec = new SR();
    recognitionRef.current = rec;
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onstart = () => setListening(true);
    rec.onresult = (e) => setInput((prev) => prev + e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    rec.onerror = () => { notify("Voice error.", "error"); setListening(false); };
    rec.start();
  };

  const t = dark ? themes.dark : themes.light;

  return (
    <div style={{ ...styles.root, background: t.bg, color: t.text, fontFamily: "'Outfit', 'Fira Code', monospace" }}>
      <style>{css(t)}</style>

      {/* Notification */}
      {notification && (
        <div style={{ ...styles.notification, background: notification.type === "error" ? t.error : t.accent, color: "#fff" }}
          className="fade-in">
          {notification.type === "error" ? "⚠️" : "✅"} {notification.msg}
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div style={styles.modalOverlay} onClick={() => setShowSettings(false)}>
          <div style={{ ...styles.modalCard, background: t.card, border: `1px solid ${t.border}` }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>⚙️ AI Provider Settings</h3>
              <button style={{ ...styles.iconBtn, color: t.text }} onClick={() => setShowSettings(false)}>
                <Icon name="close" />
              </button>
            </div>
            
            <div style={{ marginBottom: 16 }}>
              <label style={styles.label}>AI Provider</label>
              <select 
                value={apiProvider} 
                onChange={(e) => setApiProvider(e.target.value)}
                style={{ ...styles.select, background: t.inputBg, color: t.text, border: `1px solid ${t.border}` }}
              >
                <option value="mock">Offline Mock Responder (Free, No Key)</option>
                <option value="anthropic">Anthropic Claude API</option>
                <option value="gemini">Google Gemini API (Gemini 1.5 Flash)</option>
              </select>
            </div>

            {apiProvider === "anthropic" && (
              <div style={{ marginBottom: 20 }}>
                <label style={styles.label}>Anthropic API Key</label>
                <input 
                  type="password" 
                  value={anthropicKey} 
                  onChange={(e) => setAnthropicKey(e.target.value)}
                  placeholder={import.meta.env.VITE_ANTHROPIC_API_KEY ? "Using preconfigured environment key" : "sk-ant-..."} 
                  style={{ ...styles.input, background: t.inputBg, color: t.text, border: `1px solid ${t.border}` }}
                />
                <span style={{ fontSize: 11, opacity: 0.5 }}>Stored locally in your browser storage.</span>
              </div>
            )}

            {apiProvider === "gemini" && (
              <div style={{ marginBottom: 20 }}>
                <label style={styles.label}>Gemini API Key</label>
                <input 
                  type="password" 
                  value={geminiKey} 
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder={import.meta.env.VITE_GEMINI_API_KEY ? "Using preconfigured environment key" : "AIzaSy..."} 
                  style={{ ...styles.input, background: t.inputBg, color: t.text, border: `1px solid ${t.border}` }}
                />
                <span style={{ fontSize: 11, opacity: 0.5 }}>Stored locally in your browser storage.</span>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button 
                onClick={() => setShowSettings(false)} 
                style={{ ...styles.actionBtn, background: "transparent", color: t.text }}
              >
                Cancel
              </button>
              <button 
                onClick={() => saveSettings(apiProvider, anthropicKey, geminiKey)} 
                style={{ ...styles.actionBtn, background: t.accentGrad, border: "none", color: "#fff" }}
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <aside style={{ ...styles.sidebar, background: t.sidebar, transform: sidebarOpen ? "translateX(0)" : "translateX(-100%)" }}
        className="sidebar-slide">
        <div style={styles.sidebarHeader}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ ...styles.logo, background: t.accentGrad }}>
              <Icon name="bot" size={22} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, letterSpacing: 1 }}>CodeMentor</div>
              <div style={{ fontSize: 10, opacity: 0.5, letterSpacing: 2 }}>AI ASSISTANT</div>
            </div>
          </div>
          <button style={{ ...styles.iconBtn, color: t.text }} onClick={() => setSidebarOpen(false)}>
            <Icon name="close" />
          </button>
        </div>

        <button style={{ ...styles.newChatBtn, background: t.accentGrad }} onClick={newChat}>
          <Icon name="plus" size={16} /> New Chat
        </button>

        {/* Language selector */}
        <div style={{ padding: "12px 16px 4px", fontSize: 11, opacity: 0.5, letterSpacing: 2 }}>LANGUAGE</div>
        <div style={styles.langGrid}>
          {LANGUAGES.map((l) => (
            <button key={l} onClick={() => setLang(l)}
              style={{ ...styles.langBtn, background: lang === l ? t.accent : t.card, color: lang === l ? "#fff" : t.text }}>
              {l}
            </button>
          ))}
        </div>

        {/* Mode switcher */}
        <div style={{ padding: "12px 16px 4px", fontSize: 11, opacity: 0.5, letterSpacing: 2 }}>MODE</div>
        <div style={{ padding: "0 12px", display: "flex", flexDirection: "column", gap: 4 }}>
          {[
            { id: "chat", icon: "bot", label: "AI Chat" },
            { id: "editor", icon: "code", label: "Code Editor" },
            { id: "quiz", icon: "quiz", label: "Quiz Mode" },
          ].map((m) => (
            <button key={m.id} onClick={() => { setMode(m.id); if (m.id === "quiz") generateQuiz(); setSidebarOpen(false); }}
              style={{ ...styles.modeBtn, background: mode === m.id ? t.accent + "22" : "transparent", color: mode === m.id ? t.accent : t.text, borderLeft: mode === m.id ? `3px solid ${t.accent}` : "3px solid transparent" }}>
              <Icon name={m.icon} size={16} /> {m.label}
            </button>
          ))}
        </div>

        {/* Chat history */}
        <div style={{ padding: "12px 16px 4px", fontSize: 11, opacity: 0.5, letterSpacing: 2 }}>HISTORY</div>
        <div style={styles.chatList}>
          {chats.map((c) => (
            <div key={c.id} style={{ ...styles.chatItem, background: c.id === activeChatId ? t.accent + "22" : "transparent", borderLeft: c.id === activeChatId ? `3px solid ${t.accent}` : "3px solid transparent" }}>
              <button onClick={() => { setActiveChatId(c.id); setMode("chat"); setSidebarOpen(false); }}
                style={{ flex: 1, background: "none", border: "none", color: t.text, textAlign: "left", cursor: "pointer", fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                💬 {c.title}
              </button>
              {chats.length > 1 && (
                <button onClick={() => deleteChat(c.id)} style={{ ...styles.iconBtn, color: t.textMuted, opacity: 0.5 }}>
                  <Icon name="trash" size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && <div style={styles.overlay} onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <main style={styles.main}>
        {/* Header */}
        <header style={{ ...styles.header, background: t.headerBg, borderBottom: `1px solid ${t.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button style={{ ...styles.iconBtn, color: t.text }} onClick={() => setSidebarOpen(true)}>
              <Icon name="menu" />
            </button>
            <div style={{ ...styles.headerLogo, background: t.accentGrad }}>
              <Icon name="bot" size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>CodeMentor AI</div>
              <div style={{ fontSize: 11, color: t.accent }}>
                ● {lang} Mode • {mode === "chat" ? "Chat" : mode === "editor" ? "Editor" : "Quiz"}
                {apiProvider !== "mock" && <span style={{ opacity: 0.6, marginLeft: 8 }}>({apiProvider})</span>}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button style={{ ...styles.iconBtn, color: t.text }} onClick={() => setShowSettings(true)} title="AI Provider Settings">
              <Icon name="settings" />
            </button>
            <button style={{ ...styles.iconBtn, color: t.text }} onClick={() => setDark((d) => !d)} title="Toggle theme">
              <Icon name={dark ? "sun" : "moon"} />
            </button>
          </div>
        </header>

        {/* Content */}
        <div style={styles.content}>
          {mode === "chat" && (
            <ChatView
              chat={activeChat} loading={loading} t={t}
              copied={copied} onCopy={copyCode} onDownload={downloadCode}
              messagesEndRef={messagesEndRef}
              onQuickPrompt={sendMessage}
            />
          )}
          {mode === "editor" && (
            <EditorView
              code={editorCode} setCode={setEditorCode} lang={lang}
              t={t} onExplain={explainCode} onCopy={() => copyCode(editorCode, "editor")}
              onDownload={() => downloadCode(editorCode, lang)} copied={copied}
            />
          )}
          {mode === "quiz" && (
            <QuizView
              quiz={quizData} loading={loading} t={t}
              answer={quizAnswer} setAnswer={setQuizAnswer}
              onNewQuiz={generateQuiz}
            />
          )}
        </div>

        {/* Input bar (chat mode only) */}
        {mode === "chat" && (
          <div style={{ ...styles.inputBar, background: t.inputBg, borderTop: `1px solid ${t.border}` }}>
            <div style={{ ...styles.inputWrap, background: t.card, border: `1px solid ${t.border}` }}>
              <textarea ref={textareaRef} value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                placeholder={`Ask anything about ${lang}... (Enter to send, Shift+Enter for newline)`}
                rows={1} style={{ ...styles.textarea, color: t.text, caretColor: t.accent }}
                className="auto-resize" />
              <div style={{ display: "flex", gap: 4, paddingRight: 6 }}>
                <button onClick={startVoice}
                  style={{ ...styles.sendBtn, background: listening ? "#ef4444" : t.card, color: listening ? "#fff" : t.accent }}
                  title="Voice input">
                  <Icon name="mic" size={16} />
                </button>
                <button onClick={() => sendMessage()}
                  disabled={!input.trim() || loading}
                  style={{ ...styles.sendBtn, background: input.trim() && !loading ? t.accentGrad : t.card, color: input.trim() && !loading ? "#fff" : t.textMuted }}>
                  <Icon name="send" size={16} />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// ─── Chat View ────────────────────────────────────────────────────────────────
function ChatView({ chat, loading, t, copied, onCopy, onDownload, messagesEndRef, onQuickPrompt }) {
  if (!chat?.messages.length) {
    return (
      <div style={styles.emptyState}>
        <div style={{ ...styles.emptyIcon, background: t.accentGrad }} className="pulse-icon">
          <Icon name="bot" size={40} />
        </div>
        <h2 style={{ fontSize: 24, fontWeight: 700, margin: "16px 0 8px", background: t.accentGrad, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          CodeMentor AI
        </h2>
        <p style={{ color: t.textMuted, marginBottom: 28, maxWidth: 400, textAlign: "center", lineHeight: 1.6 }}>
          Your personal coding teacher! Ask me anything — I'll explain it simply, write code, fix bugs, or suggest projects.
        </p>
        <div style={styles.quickGrid}>
          {QUICK_PROMPTS.map((q, i) => (
            <button key={i} onClick={() => onQuickPrompt(q.prompt)}
              style={{ ...styles.quickBtn, background: t.card, border: `1px solid ${t.border}`, color: t.text }}
              className="quick-btn">
              <span style={{ fontSize: 13 }}>{q.label}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={styles.messages}>
      {chat.messages.map((msg, i) => (
        <MessageBubble key={i} msg={msg} t={t} copied={copied} onCopy={onCopy} onDownload={onDownload} />
      ))}
      {loading && (
        <div style={{ display: "flex", gap: 12, padding: "8px 0", alignItems: "flex-start" }}>
          <div style={{ ...styles.avatar, background: t.accentGrad }}>
            <Icon name="bot" size={16} />
          </div>
          <div style={{ ...styles.bubble, background: t.card, border: `1px solid ${t.border}` }}>
            <div style={styles.typingDots} className="typing">
              <span /><span /><span />
            </div>
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </div>
  );
}

function MessageBubble({ msg, t, copied, onCopy, onDownload }) {
  const isUser = msg.role === "user";
  const parts = parseMessage(msg.content);
  return (
    <div style={{ display: "flex", gap: 12, padding: "6px 0", alignItems: "flex-start", flexDirection: isUser ? "row-reverse" : "row" }}
      className="msg-fade">
      <div style={{ ...styles.avatar, background: isUser ? t.userAvatarBg : t.accentGrad, flexShrink: 0 }}>
        <Icon name={isUser ? "user" : "bot"} size={16} />
      </div>
      <div style={{ maxWidth: "78%", display: "flex", flexDirection: "column", gap: 8 }}>
        {parts.map((part, j) =>
          part.type === "code" ? (
            <CodeBlock key={j} code={part.content} lang={part.lang} t={t} copied={copied} onCopy={onCopy} onDownload={onDownload} />
          ) : (
            <div key={j} style={{ ...styles.bubble, background: isUser ? t.userBubble : t.card, border: `1px solid ${t.border}`, color: t.text }}
              dangerouslySetInnerHTML={{ __html: formatText(part.content) }} />
          )
        )}
      </div>
    </div>
  );
}

function CodeBlock({ code, lang, t, copied, onCopy, onDownload }) {
  const id = `${lang}-${code.slice(0, 10)}`;
  return (
    <div style={{ ...styles.codeBlock, background: t.codeBg, border: `1px solid ${t.border}` }}>
      <div style={{ ...styles.codeHeader, borderBottom: `1px solid ${t.border}` }}>
        <span style={{ ...styles.langTag, background: t.accent + "22", color: t.accent }}>
          {lang || "code"}
        </span>
        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={() => onCopy(code, id)} style={{ ...styles.codeBtn, color: t.accent }}>
            {copied === id ? <Icon name="check" size={14} /> : <Icon name="copy" size={14} />}
            {copied === id ? "Copied!" : "Copy"}
          </button>
          <button onClick={() => onDownload(code, lang)} style={{ ...styles.codeBtn, color: t.textMuted }}>
            <Icon name="download" size={14} /> Save
          </button>
        </div>
      </div>
      <pre style={styles.pre}>
        <code dangerouslySetInnerHTML={{ __html: highlight(code, lang.toLowerCase()) }} />
      </pre>
    </div>
  );
}

// ─── Editor View ─────────────────────────────────────────────────────────────
function EditorView({ code, setCode, lang, t, onExplain, onCopy, onDownload, copied }) {
  return (
    <div style={{ padding: 24, height: "100%", display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>💻 Code Editor</h2>
          <p style={{ margin: "4px 0 0", color: t.textMuted, fontSize: 13 }}>Write code and get AI explanations</p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={onCopy} style={{ ...styles.actionBtn, background: t.card, border: `1px solid ${t.border}`, color: t.text }}>
            <Icon name="copy" size={15} /> Copy
          </button>
          <button onClick={onDownload} style={{ ...styles.actionBtn, background: t.card, border: `1px solid ${t.border}`, color: t.text }}>
            <Icon name="download" size={15} /> Download
          </button>
          <button onClick={onExplain} style={{ ...styles.actionBtn, background: t.accentGrad, border: "none", color: "#fff" }}>
            <Icon name="bot" size={15} /> Explain with AI
          </button>
        </div>
      </div>
      <div style={{ ...styles.editorWrap, background: t.codeBg, border: `1px solid ${t.border}`, flex: 1 }}>
        <div style={{ ...styles.editorHeader, borderBottom: `1px solid ${t.border}` }}>
          <span style={{ ...styles.langTag, background: t.accent + "22", color: t.accent }}>{lang}</span>
          <div style={{ display: "flex", gap: 6 }}>
            <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#ff5f57" }} />
            <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#febc2e" }} />
            <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#28c840" }} />
          </div>
        </div>
        <textarea value={code} onChange={(e) => setCode(e.target.value)}
          style={{ ...styles.editorArea, color: t.text, background: "transparent", caretColor: t.accent }}
          spellCheck={false} />
      </div>
    </div>
  );
}

// ─── Quiz View ────────────────────────────────────────────────────────────────
function QuizView({ quiz, loading, t, answer, setAnswer, onNewQuiz }) {
  if (loading) return (
    <div style={styles.emptyState}>
      <div style={{ ...styles.emptyIcon, background: t.accentGrad }} className="spin">
        <Icon name="quiz" size={36} />
      </div>
      <p style={{ color: t.textMuted, marginTop: 16 }}>Generating quiz question…</p>
    </div>
  );
  if (!quiz) return null;
  const opts = quiz.options || [];
  const correct = quiz.answer;
  return (
    <div style={{ padding: 24, maxWidth: 640, margin: "0 auto", width: "100%" }}>
      <div style={{ ...styles.quizCard, background: t.card, border: `1px solid ${t.border}` }} className="fade-in">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <span style={{ ...styles.langTag, background: t.accent + "22", color: t.accent }}>
            <Icon name="quiz" size={14} /> {quiz.concept || "Quiz"}
          </span>
          <button onClick={onNewQuiz} style={{ ...styles.actionBtn, background: t.accentGrad, border: "none", color: "#fff" }}>
            <Icon name="plus" size={14} /> New Question
          </button>
        </div>
        <h3 style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.5, marginBottom: 20 }}>{quiz.question}</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {opts.map((opt, i) => {
            const letter = opt[0];
            const isSelected = answer === letter;
            const isCorrect = letter === correct;
            let bg = t.inputBg;
            let border = t.border;
            let color = t.text;
            if (answer) {
              if (isCorrect) { bg = "#22c55e22"; border = "#22c55e"; color = "#22c55e"; }
              else if (isSelected && !isCorrect) { bg = "#ef444422"; border = "#ef4444"; color = "#ef4444"; }
            }
            return (
              <button key={i} onClick={() => !answer && setAnswer(letter)}
                style={{ ...styles.quizOpt, background: bg, border: `1px solid ${border}`, color, cursor: answer ? "default" : "pointer" }}
                className={!answer ? "quiz-opt" : ""}>
                <span style={{ fontWeight: 700, minWidth: 20 }}>{letter}</span>
                {opt.slice(2)}
                {answer && isCorrect && <span style={{ marginLeft: "auto" }}>✅</span>}
                {answer && isSelected && !isCorrect && <span style={{ marginLeft: "auto" }}>❌</span>}
              </button>
            );
          })}
        </div>
        {answer && (
          <div style={{ ...styles.explanation, background: t.accent + "11", border: `1px solid ${t.accent + "44"}`, borderLeft: `4px solid ${t.accent}` }}
            className="fade-in">
            <strong>💡 Explanation:</strong><br />{quiz.explanation}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Themes ───────────────────────────────────────────────────────────────────
const themes = {
  dark: {
    bg: "#0d0f14",
    sidebar: "#13161e",
    headerBg: "#0d0f14ee",
    card: "#1a1d27",
    codeBg: "#0a0c10",
    inputBg: "#13161e",
    border: "#1e2230",
    text: "#e8eaf0",
    textMuted: "#6b7280",
    accent: "#6ee7b7",
    accentGrad: "linear-gradient(135deg,#6ee7b7,#3b82f6)",
    userBubble: "#1e2744",
    userAvatarBg: "#3b82f6",
    error: "#ef4444",
  },
  light: {
    bg: "#f5f7fb",
    sidebar: "#ffffff",
    headerBg: "#f5f7fbee",
    card: "#ffffff",
    codeBg: "#1a1d27",
    inputBg: "#ffffff",
    border: "#e2e8f0",
    text: "#1a202c",
    textMuted: "#64748b",
    accent: "#0ea5e9",
    accentGrad: "linear-gradient(135deg,#0ea5e9,#6366f1)",
    userBubble: "#dbeafe",
    userAvatarBg: "#3b82f6",
    error: "#ef4444",
  },
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = {
  root: { display: "flex", height: "100vh", overflow: "hidden", position: "relative" },
  sidebar: { width: 260, flexShrink: 0, display: "flex", flexDirection: "column", overflow: "hidden", position: "fixed", left: 0, top: 0, bottom: 0, zIndex: 100, boxShadow: "4px 0 24px rgba(0,0,0,0.3)", transition: "transform 0.3s cubic-bezier(.4,0,.2,1)" },
  overlay: { position: "fixed", inset: 0, zIndex: 99, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(2px)" },
  sidebarHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 16px 14px" },
  logo: { width: 36, height: 36, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" },
  headerLogo: { width: 30, height: 30, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" },
  newChatBtn: { margin: "0 12px 12px", padding: "10px 16px", border: "none", borderRadius: 10, cursor: "pointer", color: "#fff", fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center", gap: 8, fontFamily: "inherit" },
  langGrid: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, padding: "4px 12px 12px" },
  langBtn: { padding: "6px 4px", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 11, fontWeight: 600, fontFamily: "inherit", transition: "all 0.2s" },
  modeBtn: { display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 14, fontWeight: 500, transition: "all 0.2s", textAlign: "left", fontFamily: "inherit" },
  chatList: { flex: 1, overflowY: "auto", padding: "4px 12px" },
  chatItem: { display: "flex", alignItems: "center", borderRadius: 8, marginBottom: 2, overflow: "hidden" },
  main: { flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", marginLeft: 0 },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px", backdropFilter: "blur(16px)", zIndex: 10, position: "sticky", top: 0 },
  content: { flex: 1, overflowY: "auto", padding: "0" },
  messages: { display: "flex", flexDirection: "column", padding: "20px", gap: 4, maxWidth: 800, margin: "0 auto", width: "100%" },
  emptyState: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh", padding: 24 },
  emptyIcon: { width: 80, height: 80, borderRadius: 24, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" },
  quickGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 10, maxWidth: 600, width: "100%" },
  quickBtn: { padding: "12px 16px", border: "none", borderRadius: 12, cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s", textAlign: "left" },
  avatar: { width: 32, height: 32, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", flexShrink: 0 },
  bubble: { padding: "12px 16px", borderRadius: 14, lineHeight: 1.7, fontSize: 14 },
  codeBlock: { borderRadius: 14, overflow: "hidden", fontSize: 13 },
  codeHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 14px" },
  langTag: { padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 5 },
  codeBtn: { background: "none", border: "none", cursor: "pointer", fontSize: 12, display: "flex", alignItems: "center", gap: 4, padding: "2px 6px", borderRadius: 6, fontFamily: "inherit", transition: "opacity 0.2s" },
  pre: { margin: 0, padding: "14px 16px", overflowX: "auto", lineHeight: 1.7 },
  inputBar: { padding: "12px 20px", backdropFilter: "blur(16px)" },
  inputWrap: { display: "flex", alignItems: "flex-end", borderRadius: 14, overflow: "hidden", maxWidth: 800, margin: "0 auto" },
  textarea: { flex: 1, border: "none", outline: "none", background: "transparent", padding: "12px 14px", fontSize: 14, fontFamily: "inherit", resize: "none", lineHeight: 1.6, minHeight: 44, maxHeight: 160 },
  sendBtn: { width: 36, height: 36, border: "none", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s", margin: "4px 2px", flexShrink: 0 },
  iconBtn: { background: "none", border: "none", cursor: "pointer", padding: 6, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", transition: "opacity 0.2s", fontFamily: "inherit" },
  notification: { position: "fixed", top: 20, right: 20, zIndex: 1000, padding: "12px 20px", borderRadius: 12, fontSize: 14, fontWeight: 600, boxShadow: "0 8px 24px rgba(0,0,0,0.3)" },
  typingDots: { display: "flex", gap: 5, alignItems: "center", padding: "2px 4px" },
  editorWrap: { borderRadius: 14, overflow: "hidden", display: "flex", flexDirection: "column" },
  editorHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 14px" },
  editorArea: { flex: 1, border: "none", outline: "none", padding: "16px", fontSize: 14, fontFamily: "'Fira Code','Cascadia Code',monospace", resize: "none", lineHeight: 1.8, minHeight: 360 },
  actionBtn: { display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", border: "none", borderRadius: 10, cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: "inherit", transition: "all 0.2s" },
  quizCard: { borderRadius: 18, padding: 28 },
  quizOpt: { display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", border: "none", borderRadius: 12, cursor: "pointer", fontSize: 14, fontFamily: "inherit", textAlign: "left", transition: "all 0.2s", width: "100%" },
  explanation: { marginTop: 20, padding: 16, borderRadius: 12, fontSize: 14, lineHeight: 1.7 },
  
  // Settings modal styles
  modalOverlay: { position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center" },
  modalCard: { width: "90%", maxWidth: 440, borderRadius: 16, padding: 24, boxShadow: "0 10px 30px rgba(0,0,0,0.4)" },
  label: { display: "block", fontSize: 13, fontWeight: 600, marginBottom: 8, opacity: 0.8 },
  select: { width: "100%", padding: "10px 12px", borderRadius: 10, outline: "none", fontSize: 14, fontFamily: "inherit", marginBottom: 16 },
  input: { width: "100%", padding: "10px 12px", borderRadius: 10, outline: "none", fontSize: 14, fontFamily: "inherit", marginBottom: 6 },
};

// ─── Dynamic CSS ──────────────────────────────────────────────────────────────
const css = (t) => `
  @import url('https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500;600;700&family=Outfit:wght@300;400;500;600;700;800&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Outfit', sans-serif; }
  ::-webkit-scrollbar { width: 4px; height: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: ${t.border}; border-radius: 4px; }
  .sidebar-slide { transition: transform 0.3s cubic-bezier(.4,0,.2,1); }
  .fade-in { animation: fadeIn 0.3s ease; }
  .msg-fade { animation: msgFade 0.3s ease; }
  @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:none; } }
  @keyframes msgFade { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:none; } }
  .pulse-icon { animation: pulse 3s ease-in-out infinite; }
  @keyframes pulse { 0%,100%{transform:scale(1);} 50%{transform:scale(1.06);} }
  .spin { animation: spin 1.5s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .typing span { width:8px; height:8px; background:${t.accent}; border-radius:50%; display:inline-block; animation: dot 1.2s ease-in-out infinite; }
  .typing span:nth-child(2) { animation-delay:0.2s; }
  .typing span:nth-child(3) { animation-delay:0.4s; }
  @keyframes dot { 0%,80%,100%{transform:scale(0.7);opacity:0.4;} 40%{transform:scale(1);opacity:1;} }
  .quick-btn:hover { transform:translateY(-2px); box-shadow:0 4px 16px rgba(0,0,0,0.15); }
  .quiz-opt:hover { transform:translateX(4px); }
  .inline-code { background:${t.accent}22; color:${t.accent}; padding:2px 6px; border-radius:4px; font-family:'Fira Code',monospace; font-size:0.9em; }
  .auto-resize { overflow:hidden; }
  code .k { color:#7dd3fc; font-weight:600; }
  code .s { color:#86efac; }
  code .c { color:#6b7280; font-style:italic; }
  code .n { color:#fbbf24; }
`;

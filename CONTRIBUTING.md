# Contributing to PowerX CRM

First off, thank you for considering contributing to PowerX CRM! It's people like you that make PowerX CRM such a great tool.

## Code of Conduct

This project and everyone participating in it is governed by our Code of Conduct. By participating, you are expected to uphold this code.

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check the existing issues as you might find out that you don't need to create one. When you are creating a bug report, please include as many details as possible:

* **Use a clear and descriptive title**
* **Describe the exact steps to reproduce the problem**
* **Provide specific examples to demonstrate the steps**
* **Describe the behavior you observed and what behavior you expected**
* **Include screenshots if possible**
* **Include your environment details** (OS, Node version, etc.)

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion, please include:

* **Use a clear and descriptive title**
* **Provide a detailed description of the suggested enhancement**
* **Explain why this enhancement would be useful**
* **List some examples of how it would be used**

### Pull Requests

* Fork the repo and create your branch from `master`
* If you've added code that should be tested, add tests
* Ensure the test suite passes
* Make sure your code lints
* Write a clear commit message

## Development Process

1. **Fork and Clone**
   ```bash
   git clone https://github.com/Himani1805/PowerX.git
   cd powerx-crm
   ```

2. **Create a Branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

3. **Make Your Changes**
   - Write clean, readable code
   - Follow existing code style
   - Add comments where necessary
   - Update documentation

4. **Test Your Changes**
   ```bash
   # Backend
   cd backend
   npm test
   
   # Frontend
   cd frontend
   npm run build
   ```

5. **Commit Your Changes**
   ```bash
   git add .
   git commit -m "Add: Brief description of changes"
   ```

6. **Push to Your Fork**
   ```bash
   git push origin feature/your-feature-name
   ```

7. **Submit a Pull Request**
   - Go to the original repository
   - Click "New Pull Request"
   - Select your fork and branch
   - Fill in the PR template

## Coding Standards

### JavaScript/React
- Use ES6+ syntax
- Use functional components and hooks in React
- Follow ESLint rules
- Use meaningful variable names
- Keep functions small and focused

### Git Commit Messages
- Use present tense ("Add feature" not "Added feature")
- Use imperative mood ("Move cursor to..." not "Moves cursor to...")
- Limit first line to 72 characters
- Reference issues and PRs when applicable

Examples:
```
Add: User authentication feature
Fix: Dashboard loading issue (#123)
Update: API documentation
Refactor: Lead management controller
```

### Testing
- Write unit tests for new features
- Ensure all tests pass before submitting PR
- Aim for high test coverage

## Project Structure Guidelines

### Backend
```
src/
├── controllers/   # Request handlers
├── middleware/    # Express middleware
├── routes/       # API routes
├── services/     # Business logic
└── utils/        # Helper functions
```

### Frontend
```
src/
├── components/   # Reusable UI components
├── features/     # Redux slices and API
├── pages/       # Route components
└── app/         # Store configuration
```

## Questions?

Feel free to open an issue with your question or reach out to the maintainers.

Thank you for contributing! 🎉

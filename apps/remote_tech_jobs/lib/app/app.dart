import 'package:core_ui/core_ui.dart';
import 'package:material_ui/material_ui.dart';

class App extends StatelessWidget {
  const App({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Remote Tech Jobs',
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      home: const _ThemePreview(),
    );
  }
}

class _ThemePreview extends StatelessWidget {
  const _ThemePreview();

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    return Scaffold(
      body: Padding(
        padding: const EdgeInsets.all(AppSpacing.screenPadding),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Remote Tech Jobs', style: textTheme.displayLarge),
            const SizedBox(height: AppSpacing.s8),
            Text('Find your next role.', style: textTheme.bodyMedium),
            const SizedBox(height: AppSpacing.s16),
            Text('€70k – €95k', style: AppTypography.salaryBadge),
          ],
        ),
      ),
    );
  }
}
